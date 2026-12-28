// Shared Stripe fulfillment for this site: the verified event arrives either
// from /api/pay/webhook (after STRIPE_WEBHOOK_SECRET verification) or from
// /api/pay/relay via handleShipsiteRelay (after relay verification). This
// module therefore checks NO signature and NO relay secret; it dedupes by
// Stripe event id AND by order/business effect, then grants or revokes the
// entitlement and records the first-party analytics events.

function jsonSafe(value) {
  try { return JSON.stringify(value ?? {}); } catch { return "{}"; }
}

async function ensureTables(db) {
  await db.batch([
    db.prepare(`CREATE TABLE IF NOT EXISTS shipsite_orders (
      id TEXT PRIMARY KEY,
      provider TEXT NOT NULL DEFAULT 'stripe',
      livemode INTEGER NOT NULL DEFAULT 0,
      client_ref TEXT,
      user_sub TEXT,
      user_email TEXT,
      tier TEXT NOT NULL,
      period TEXT,
      price_id TEXT,
      amount_usd REAL,
      currency TEXT,
      status TEXT NOT NULL DEFAULT 'pending',
      stripe_session_id TEXT,
      stripe_subscription_id TEXT,
      stripe_invoice_id TEXT,
      stripe_payment_intent_id TEXT,
      refunded_at TEXT,
      metadata TEXT,
      created_at TEXT NOT NULL,
      paid_at TEXT
    )`),
    db.prepare(`CREATE TABLE IF NOT EXISTS shipsite_plans (
      client_ref TEXT NOT NULL,
      tier TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'active',
      current_period_end INTEGER,
      updated_at TEXT,
      PRIMARY KEY (client_ref, tier)
    )`),
    db.prepare(`CREATE TABLE IF NOT EXISTS shipsite_processed_events (
      event_id TEXT PRIMARY KEY,
      event_type TEXT NOT NULL,
      processed_at_ms INTEGER NOT NULL
    )`),
    db.prepare("CREATE INDEX IF NOT EXISTS idx_shipsite_orders_session ON shipsite_orders (stripe_session_id)"),
  ]);
}

function periodEndFromSession(session) {
  const sub = session?.subscription_details ?? null;
  if (typeof sub?.current_period_end === "number" && sub.current_period_end > 0) return sub.current_period_end * 1000;
  if (typeof session?.current_period_end === "number" && session.current_period_end > 0) return session.current_period_end * 1000;
  return null;
}

function amountUsd(session) {
  if (typeof session?.amount_total !== "number") return null;
  const currency = String(session.currency || "usd").toLowerCase();
  if (currency === "usd") return session.amount_total / 100;
  return null;
}

async function recordEvent(db, name, props) {
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  const id = "evt_" + Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  await db.prepare("INSERT INTO shipsite_events (id, name, path, props, occurred_at, sid) VALUES (?, ?, ?, ?, ?, ?)")
    .bind(id, name, "/api/pay/webhook", jsonSafe(props), new Date().toISOString(), null).run();
}

/**
 * Fulfill an already-verified Stripe event. Returns {received:true} only
 * after the DB writes commit; throws on failure; returns false when the
 * event cannot be confirmed (so the relay answers fulfillment_unconfirmed).
 */
export async function fulfillStripeEvent(event, env) {
  if (!env.DB) throw new Error("db_missing");
  if (!event || typeof event.id !== "string" || typeof event.type !== "string") return false;
  const projectId = env.SHIPSITE_PROJECT_ID || null;

  const refundType = "charge.refunded";
  const startTypes = new Set(["checkout.session.completed", "checkout.session.async_payment_succeeded"]);
  if (!startTypes.has(event.type) && event.type !== refundType) {
    // Acknowledge unrelated notifications without side effects.
    return { received: true, ignored: true };
  }

  await ensureTables(env.DB);

  // Dedupe by Stripe event id across webhook and relay deliveries.
  const inserted = await env.DB.prepare(
    "INSERT OR IGNORE INTO shipsite_processed_events (event_id, event_type, processed_at_ms) VALUES (?, ?, ?)",
  ).bind(event.id, String(event.type).slice(0, 120), Date.now()).run();
  if (!inserted.meta?.changes) return { received: true, duplicate: true };

  const object = event.data?.object ?? {};

  if (event.type === refundType) {
    // Refunds: revoke by the refund's payment intent / order reference.
    const pi = typeof object.payment_intent === "string" ? object.payment_intent : null;
    const metadata = object.metadata ?? {};
    const orderId = typeof metadata.order_id === "string" ? metadata.order_id : null;
    const refundedAt = new Date().toISOString();
    if (orderId) {
      const order = await env.DB.prepare("SELECT id, status FROM shipsite_orders WHERE id=?").bind(orderId).first();
      if (order && order.status !== "refunded") {
        await env.DB.batch([
          env.DB.prepare("UPDATE shipsite_orders SET status='refunded', refunded_at=? WHERE id=?").bind(refundedAt, orderId),
          env.DB.prepare("UPDATE shipsite_plans SET status='refunded', updated_at=? WHERE client_ref IN (SELECT client_ref FROM shipsite_orders WHERE id=?)")
            .bind(refundedAt, orderId),
        ]);
        await recordEvent(env.DB, "refund", { order_id: orderId, refund_id: object.id ?? null, livemode: event.livemode === true });
        return { received: true };
      }
    }
    if (pi) {
      const order = await env.DB.prepare("SELECT id, status FROM shipsite_orders WHERE stripe_payment_intent_id=? AND status!='refunded'")
        .bind(pi).first();
      if (order) {
        await env.DB.batch([
          env.DB.prepare("UPDATE shipsite_orders SET status='refunded', refunded_at=? WHERE id=?").bind(refundedAt, order.id),
          env.DB.prepare("UPDATE shipsite_plans SET status='refunded', updated_at=? WHERE client_ref IN (SELECT client_ref FROM shipsite_orders WHERE id=?)")
            .bind(refundedAt, order.id),
        ]);
        await recordEvent(env.DB, "refund", { order_id: order.id, refund_id: object.id ?? null, livemode: event.livemode === true });
        return { received: true };
      }
    }
    return { received: true, ignored: true };
  }

  // checkout.session.completed / checkout.session.async_payment_succeeded
  if (object.payment_status !== "paid") {
    // An unpaid (or async-pending) session stays pending — no grant.
    return { received: true, pending: true };
  }

  const metadata = object.metadata ?? {};
  const tagged = metadata.shipsite_project_id;
  if (projectId && tagged != null && tagged !== "" && String(tagged) !== projectId) {
    return { received: true, ignored: true, project_mismatch: true };
  }

  // Dedupe by order/business effect: the order row moves pending -> paid once.
  const orderId = typeof metadata.order_id === "string" ? metadata.order_id : null;
  const tier = typeof metadata.shipsite_tier_id === "string" ? metadata.shipsite_tier_id : null;
  let order = null;
  if (orderId) order = await env.DB.prepare("SELECT id, status, tier, client_ref, user_sub, user_email FROM shipsite_orders WHERE id=?").bind(orderId).first();
  if (!order && typeof object.id === "string") {
    order = await env.DB.prepare("SELECT id, status, tier, client_ref, user_sub, user_email FROM shipsite_orders WHERE stripe_session_id=?")
      .bind(object.id).first();
  }
  if (!order) return { received: true, ignored: true, no_order: true };
  if (order.status === "paid") return { received: true, duplicate: true };
  if (tier && order.tier && tier !== order.tier) return { received: true, ignored: true, tier_mismatch: true };
  if (object.livemode === true && order.livemode !== 1) return { received: true, ignored: true, mode_mismatch: true };

  const paidAt = new Date().toISOString();
  const periodEnd = periodEndFromSession(object);
  const amount = amountUsd(object);
  await env.DB.batch([
    env.DB.prepare(
      "UPDATE shipsite_orders SET status='paid', paid_at=?, stripe_session_id=?, stripe_subscription_id=?, stripe_payment_intent_id=?, amount_usd=?, currency=? WHERE id=? AND status!='paid'",
    ).bind(
      paidAt,
      typeof object.id === "string" ? object.id : null,
      typeof object.subscription === "string" ? object.subscription : null,
      typeof object.payment_intent === "string" ? object.payment_intent : null,
      amount,
      String(object.currency || "usd").toLowerCase(),
      order.id,
    ),
    // Entitlement: shipsite_plans keyed by the checkout's client_ref (the
    // signed-in session row) so /api/auth/me (module and fallback) agrees.
    env.DB.prepare(
      "INSERT INTO shipsite_plans (client_ref, tier, status, current_period_end, updated_at) VALUES (?, ?, 'active', ?, ?) " +
      "ON CONFLICT (client_ref, tier) DO UPDATE SET status='active', current_period_end=excluded.current_period_end, updated_at=excluded.updated_at",
    ).bind(order.client_ref, order.tier, periodEnd, paidAt),
  ]);
  await recordEvent(env.DB, "checkout_completed", {
    order_id: order.id,
    tier: order.tier,
    amount_usd: amount,
    currency: String(object.currency || "usd").toLowerCase(),
    livemode: event.livemode === true,
    subscription: typeof object.subscription === "string",
    stripe_event_id: event.id,
  });
  await recordEvent(env.DB, "purchase", {
    order_id: order.id,
    tier: order.tier,
    amount_usd: amount,
    currency: String(object.currency || "usd").toLowerCase(),
    livemode: event.livemode === true,
    stripe_event_id: event.id,
  });
  return { received: true };
}
