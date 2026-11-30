"use client";

import { useState } from "react";

/**
 * Prepares a WhatsApp message for staff to review, edit and send themselves.
 * Nothing is sent automatically: the button only opens WhatsApp with the text filled in.
 */
export function WhatsAppCompose({ phone, initial, consentNote }: { phone: string; initial: string; consentNote?: string }) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState(initial);
  if (!phone) return <p className="text-xs text-muted">No phone number to message.</p>;
  return (
    <div>
      {!open ? (
        <button type="button" className="rounded-full border border-emerald-400/50 px-3.5 py-2 text-sm text-emerald-200" onClick={() => setOpen(true)}>
          WhatsApp
        </button>
      ) : (
        <div className="mt-2 space-y-2">
          <textarea className="w-full rounded-lg border border-white/15 bg-ink p-3 text-sm text-cream" rows={4} value={text} onChange={(e) => setText(e.target.value)} />
          {consentNote && <p className="text-xs text-gold">{consentNote}</p>}
          <div className="flex gap-2">
            <a
              className="btn-gold-sm"
              href={`https://wa.me/91${phone}?text=${encodeURIComponent(text)}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              Open in WhatsApp
            </a>
            <button type="button" className="text-sm text-muted underline" onClick={() => setOpen(false)}>Cancel</button>
          </div>
          <p className="text-xs text-muted">WhatsApp opens with this message. Check it, then press send yourself.</p>
        </div>
      )}
    </div>
  );
}
