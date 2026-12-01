"use client";

import { useEffect, useState } from "react";
import { getLS, setLS } from "@/lib/storage";
import { CloseIcon } from "./Icons";

type BIP = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };
const KEY = "ab_install_dismissed";

/** "Add to Home Screen" banner for mobile. Uses the native prompt on Android, instructions on iOS. */
export function InstallPrompt() {
  const [evt, setEvt] = useState<BIP | null>(null);
  const [ios, setIos] = useState(false);
  const [show, setShow] = useState(false);

  useEffect(() => {
    if (getLS(KEY, false)) return;
    const standalone = matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone;
    if (standalone || innerWidth > 768) return;
    const onBip = (e: Event) => {
      e.preventDefault();
      setEvt(e as BIP);
      setTimeout(() => setShow(true), 30000);
    };
    window.addEventListener("beforeinstallprompt", onBip);
    const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent) && !/crios|fxios|instagram|fban|fbav/i.test(navigator.userAgent);
    let t: ReturnType<typeof setTimeout> | undefined;
    if (isIos) {
      setIos(true);
      t = setTimeout(() => setShow(true), 40000);
    }
    return () => {
      window.removeEventListener("beforeinstallprompt", onBip);
      if (t) clearTimeout(t);
    };
  }, []);

  const dismiss = () => {
    setLS(KEY, true);
    setShow(false);
  };

  if (!show || (!evt && !ios)) return null;
  return (
    <div className="fade-up fixed inset-x-3 bottom-24 z-40 rounded-xl border border-gold/30 bg-ink2 p-4 shadow-2xl md:hidden" role="dialog" aria-label="Install app">
      <div className="flex items-start gap-3">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-gold font-serif font-semibold text-deep">AB</span>
        <div className="flex-1 text-sm">
          <p className="font-medium text-cream">Add AB Glow to your home screen</p>
          <p className="mt-0.5 text-xs text-muted">
            {ios ? "Tap the Share button, then “Add to Home Screen”." : "Reorder in one tap, like an app."}
          </p>
          {evt && (
            <button
              className="btn-gold-sm mt-3"
              onClick={async () => {
                await evt.prompt();
                await evt.userChoice;
                dismiss();
              }}
            >
              Install
            </button>
          )}
        </div>
        <button onClick={dismiss} className="-m-1 p-1 text-muted" aria-label="Dismiss">
          <CloseIcon className="h-5 w-5" />
        </button>
      </div>
    </div>
  );
}
