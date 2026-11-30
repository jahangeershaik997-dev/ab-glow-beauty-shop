"use client";

export function getLS<T>(key: string, fallback: T): T {
  try {
    const v = localStorage.getItem(key);
    return v ? (JSON.parse(v) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function setLS(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage unavailable */
  }
}

const UTM_KEY = "ab_utm";

/** Save UTM params and referrer on the first visit only. */
export function captureUtm() {
  if (getLS<Record<string, string> | null>(UTM_KEY, null)) return;
  const p = new URLSearchParams(location.search);
  const out: Record<string, string> = {};
  for (const k of ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "fbclid", "gclid"]) {
    const v = p.get(k);
    if (v) out[k] = v.slice(0, 120);
  }
  if (document.referrer && !document.referrer.includes(location.host)) out.referrer = new URL(document.referrer).hostname;
  if (!out.utm_source && /instagram/i.test(navigator.userAgent)) out.utm_source = "instagram";
  out.landing = location.pathname;
  out.first_visit = new Date().toISOString();
  setLS(UTM_KEY, out);
}

export function getUtm(): Record<string, string> {
  return getLS<Record<string, string>>(UTM_KEY, {});
}
