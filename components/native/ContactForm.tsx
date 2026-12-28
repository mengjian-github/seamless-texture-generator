"use client";

import { useState, type FormEvent } from "react";
import type { UiStrings } from "@/lib/ui-strings";

type Status = "idle" | "sending" | "sent" | "error";

export default function ContactForm({ strings }: { strings: UiStrings }) {
  const c = strings.contact;
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [note, setNote] = useState<string>(c.statusIdle);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!email.trim()) {
      setStatus("error");
      setNote(c.needEmail);
      return;
    }
    if (!message.trim()) {
      setStatus("error");
      setNote(c.needMessage);
      return;
    }
    setStatus("sending");
    setNote(c.sending);
    try {
      const res = await fetch("/api/_site/contact", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name, email, message }),
      });
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; stored?: boolean };
      if (res.ok && data.ok !== false) {
        setStatus("sent");
        setNote(c.sent);
        setMessage("");
      } else {
        setStatus("error");
        setNote(c.error);
      }
    } catch {
      setStatus("error");
      setNote(c.error);
    }
  }

  return (
    <form className="contact-form" data-shipsite-contact onSubmit={handleSubmit} noValidate>
      <div className="field">
        <label className="field-label" htmlFor="contact-name">
          {c.name}
        </label>
        <input
          id="contact-name"
          name="name"
          className="field-input"
          type="text"
          autoComplete="name"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      </div>
      <div className="field">
        <label className="field-label" htmlFor="contact-email">
          {c.email}
        </label>
        <input
          id="contact-email"
          name="email"
          className="field-input"
          type="email"
          required
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
      </div>
      <div className="field">
        <label className="field-label" htmlFor="contact-message">
          {c.message}
        </label>
        <textarea
          id="contact-message"
          name="message"
          className="field-input field-textarea"
          rows={6}
          required
          value={message}
          onChange={(e) => setMessage(e.target.value)}
        />
      </div>
      <button type="submit" className="btn btn-primary contact-submit" aria-busy={status === "sending"} disabled={status === "sending"}>
        {status === "sending" ? c.sending : c.send}
      </button>
      <p className="status-line" data-shipsite-status role="status" aria-live="polite" data-state={status}>
        {note}
      </p>
    </form>
  );
}
