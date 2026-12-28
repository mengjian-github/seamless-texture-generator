// This site's own /api/auth and /api/pay handlers. They serve only what the
// platform modules (lib/shipsite-auth.mjs, lib/shipsite-relay.mjs) leave
// unhandled: lib/shipsite-auth answers /api/auth/* itself whenever the
// unified broker is bound, so everything below is the unbound fallback plus
// the payment routes. Stripe fulfillment is shared with the relay through
// fulfillStripeEvent, which takes an ALREADY VERIFIED event and does no
// signature or relay-secret checking of its own.

import { fulfillStripeEvent } from "./stripe-fulfill.mjs";

const SESSION_COOKIE = "shipsite_session";
const SESSION_HINT_COOKIE = "shipsite_session_hint";

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store", Pragma: "no-cache" },
  });
}

async function sha256Hex(text) {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function readCookieValues(request, name) {
  const header = request.headers.get("cookie") || "";
  const out = [];
  for (const part of header.split(/;\s*/)) {
    const eq = part.indexOf("=");
    if (eq > 0 && part.slice(0, eq).trim() === name) out.push(part.slice(eq + 1).trim());
  }
  return out;
}

function wantsJson(request) {
  const accept = request.headers.get("accept") || "";
  return accept.includes("application/json") || (request.headers.get("x-requested-with") || "").toLowerCase() === "fetch";
}

function clearSessionCookieHeaders(request) {
  const secure = new URL(request.url).protocol === "https:" ? "; Secure" : "";
  const common = `; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure}`;
  return [`Set-Cookie: ${SESSION_COOKIE}=${common}`, `Set-Cookie: ${SESSION_HINT_COOKIE}=${common.replace("HttpOnly; ", "")}`];
}

// --- Unbound sign-in fallbacks -------------------------------------------
// Without a bound broker (and with no direct Google client configured) the
// site says sign-in is unavailable: the header shows the disabled state via
// config, a browser start is redirected with a marker, API callers get 409.
// Never falls back on a broker error: the callback never creates a session.

function signInUnavailable(request, marker) {
  if (wantsJson(request)) return json({ error: marker, sign_in_ready: false }, 409);
  return Response.redirect(new URL(`/?sign_in=${marker}`, request.url).toString(), 302);
}

async function handleAuthFallback(request, env, pathname) {
  if (pathname === "/api/auth/config") {
    return json({ sign_in_ready: false, email_link_ready: false });
  }
  if (pathname === "/api/auth/google/start" || pathname === "/api/auth/google/callback") {
    return signInUnavailable(request, "sign_in_not_configured");
  }
  if (pathname === "/api/auth/one-tap/nonce" || pathname === "/api/auth/email/start" || pathname === "/api/auth/email/finish") {
    return json({ error: "sign_in_not_configured", sign_in_ready: false }, 409);
  }
  if (pathname === "/api/auth/me") {
    const token = readCookieValues(request, SESSION_COOKIE)[0] || "";
    if (!token || !/^[A-Za-z0-9_-]{16,128}$/.test(token) || !env.DB) return json({ signedIn: false }, 401);
    let row = null;
    try {
      const tokenHash = await sha256Hex(token);
      row = await env.DB.prepare("SELECT id, user_sub, user_email, expires_at FROM shipsite_sessions WHERE token_hash=? LIMIT 1")
        .bind(tokenHash).first();
    } catch {
      return json({ signedIn: false }, 401);
    }
    if (!row) return json({ signedIn: false }, 401);
    const rawExp = row.expires_at;
    let expMs = typeof rawExp === "number" ? rawExp : Date.parse(String(rawExp || ""));
    if (typeof rawExp === "number" && expMs < 1e12) expMs *= 1000;
    if (!Number.isFinite(expMs) || expMs <= Date.now()) return json({ signedIn: false }, 401);
    let name = null, picture = null;
    try {
      const identity = await env.DB.prepare("SELECT name, picture FROM shipsite_identities WHERE user_sub=? LIMIT 1")
        .bind(row.user_sub).first();
      if (identity) { name = identity.name || null; picture = identity.picture || null; }
    } catch { /* identity table optional */ }
    let plan = "free", subscription = false;
    try {
      const entitlement = await env.DB.prepare(
        "SELECT tier FROM shipsite_plans WHERE client_ref=? AND status='active' AND current_period_end>? ORDER BY current_period_end DESC LIMIT 1",
      ).bind(row.id, Date.now()).first();
      if (entitlement?.tier && entitlement.tier !== "free") { plan = String(entitlement.tier); subscription = true; }
    } catch { /* entitlement table optional */ }
    return json({ signedIn: true, user: { email: row.user_email, name, picture }, plan, subscription }, 200);
  }
  if (pathname === "/api/auth/logout") {
    const token = readCookieValues(request, SESSION_COOKIE)[0] || "";
    if (token && env.DB) {
      try {
        const tokenHash = await sha256Hex(token);
        await env.DB.prepare("DELETE FROM shipsite_sessions WHERE token_hash=?").bind(tokenHash).run();
      } catch { /* best-effort session cleanup */ }
    }
    const headers = new Headers({ "Cache-Control": "no-store", Pragma: "no-cache" });
    for (const c of clearSessionCookieHeaders(request)) headers.append("Set-Cookie", c);
    if (wantsJson(request)) {
      headers.set("Content-Type", "application/json");
      return new Response(JSON.stringify({ ok: true }), { status: 200, headers });
    }
    headers.set("Location", new URL("/", request.url).toString());
    return new Response(null, { status: 303, headers });
  }
  return null;
}

// --- Payment routes ------------------------------------------------------
// Sales are paused for this site (publicSalesAllowed=false, no pricing
// contract): no checkout is offered and every paid action answers 403
// sales_paused. The routes exist so that a bound relay, a webhook and the
// plan/status probes always have handlers to reach.

async function handlePayRoutes(request, env, pathname) {
  if (pathname === "/api/pay/plan") {
    return json({ paid: false, plan: "free", limits: {}, plans: {}, auth: false });
  }
  if (pathname === "/api/pay/status") {
    const liveKey = typeof env.PAYMENT_SECRET_KEY === "string" && env.PAYMENT_SECRET_KEY.startsWith("sk_live_");
    const testKey = typeof env.PAYMENT_TEST_SECRET_KEY === "string" && env.PAYMENT_TEST_SECRET_KEY.startsWith("sk_test_");
    return json({
      keysBound: liveKey || testKey,
      mode: liveKey ? "live" : testKey ? "test" : "setup",
      project: env.SHIPSITE_PROJECT_ID || null,
      products: [],
    });
  }
  if (pathname === "/api/pay/checkout" || pathname === "/api/pay/portal") {
    return json({ error: "sales_paused", sign_in_required: false }, 403);
  }
  if (pathname === "/api/pay/webhook") {
    return handleStripeWebhook(request, env);
  }
  return null;
}

// Stripe's signature scheme (Stripe-Signature: t=...,v1=... over `${t}.${body}`).
async function verifyStripeSignature(header, rawBody, secret, nowSec = Math.floor(Date.now() / 1000)) {
  if (typeof header !== "string" || typeof secret !== "string" || secret.length < 16) return false;
  const fields = header.split(",").map((part) => part.trim());
  const timestamps = fields.filter((part) => /^t=\d+$/.test(part)).map((part) => Number(part.slice(2)));
  if (timestamps.length !== 1 || Math.abs(nowSec - timestamps[0]) > 300) return false;
  const payload = new TextEncoder().encode(`${timestamps[0]}.${rawBody}`);
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["verify"]);
  for (const part of fields.filter((p) => /^v1=[a-f0-9]{64}$/i.test(p)).slice(0, 8)) {
    const sig = Uint8Array.from(part.slice(3).match(/../g), (pair) => parseInt(pair, 16));
    if (await crypto.subtle.verify("HMAC", key, sig, payload)) return true;
  }
  return false;
}

async function handleStripeWebhook(request, env) {
  if (typeof env.STRIPE_WEBHOOK_SECRET !== "string" || !env.STRIPE_WEBHOOK_SECRET) {
    return json({ error: "webhook_unconfigured" }, 503);
  }
  let rawBody = "";
  try {
    rawBody = await request.text();
    if (rawBody.length > 1024 * 1024) return json({ error: "body_too_large" }, 413);
    if (!(await verifyStripeSignature(request.headers.get("stripe-signature"), rawBody, env.STRIPE_WEBHOOK_SECRET))) {
      return json({ error: "signature_invalid" }, 400);
    }
    const event = JSON.parse(rawBody);
    const outcome = await fulfillStripeEvent(event, env);
    return json(outcome && typeof outcome === "object" ? outcome : { received: true });
  } catch (error) {
    if (error instanceof SyntaxError) return json({ error: "bad_json" }, 400);
    return json({ error: "fulfillment_exception" }, 503);
  }
}

export async function handleSiteApi(request, env) {
  let pathname = "/";
  try { pathname = new URL(request.url).pathname.replace(/\/+$/, "") || "/"; } catch { return null; }
  if (!pathname.startsWith("/api/auth/") && !pathname.startsWith("/api/pay/")) return null;
  const auth = await handleAuthFallback(request, env, pathname);
  if (auth) return auth;
  return handlePayRoutes(request, env, pathname);
}

export { fulfillStripeEvent };
