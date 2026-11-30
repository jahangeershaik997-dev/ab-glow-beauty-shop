"use client";

import { useEffect, useState } from "react";
import { site } from "@/config/site";
import {
  CONTACT_MESSAGE,
  coarsen,
  compareByLocation,
  deliveryEta,
  resolveDelivery,
  type AssignMode,
  type Assignment,
  type Coords,
} from "@/lib/delivery";
import { inr } from "@/lib/format";
import { LocateIcon } from "./Icons";
import { useStore } from "./StoreProvider";

export type DeliveryState = {
  pincode: string;
  mode: AssignMode;
  /** Coarsened (~110 m) and kept in memory only; never sent to analytics. */
  coords: Coords | null;
  result: Assignment | null;
};

type Loc =
  | { state: "idle" }
  | { state: "explain" }
  | { state: "asking" }
  | { state: "error"; message: string }
  | { state: "found"; coords: Coords };

/**
 * Pincode check + optional "Use my location".
 * Location is requested only after the customer reads the explanation and taps
 * "Allow"; it is used in this browser to compare distances and is not stored.
 */
export function DeliveryCheck({ onChange, compact = false }: { onChange?: (s: DeliveryState) => void; compact?: boolean }) {
  const store = useStore();
  const [pin, setPin] = useState("");
  const [mode, setMode] = useState<AssignMode>("pincode");
  const [loc, setLoc] = useState<Loc>({ state: "idle" });

  const coords = loc.state === "found" ? loc.coords : null;
  const result: Assignment | null = pin.length === 6 ? resolveDelivery(store, { pincode: pin, mode, coords }) : null;

  useEffect(() => {
    onChange?.({ pincode: pin, mode, coords: mode === "location" ? coords : null, result });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pin, mode, coords?.lat, coords?.lng, result?.status, result && "branch" in result ? result.branch.id : ""]);

  function requestLocation() {
    if (!("geolocation" in navigator)) {
      setLoc({ state: "error", message: "Location is not available in this browser. Please type your pincode." });
      return;
    }
    setLoc({ state: "asking" });
    navigator.geolocation.getCurrentPosition(
      (pos) => setLoc({ state: "found", coords: coarsen({ lat: pos.coords.latitude, lng: pos.coords.longitude }) }),
      (err) =>
        setLoc({
          state: "error",
          message:
            err.code === err.PERMISSION_DENIED
              ? "Location permission was not given. No problem, just type your delivery pincode."
              : "We could not get your location. Please type your delivery pincode.",
        }),
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 },
    );
  }

  // What the location tells us on its own (before the pincode is known).
  const locInfo = coords ? compareByLocation(coords, store.branches) : null;
  const eta = deliveryEta(store.settings);

  return (
    <div className={compact ? "" : "rounded-xl border border-white/10 bg-ink2 p-5"}>
      {!compact && <p className="eyebrow">Check same-day delivery</p>}
      <div className="mt-3 flex gap-2">
        <label className="flex-1">
          <span className="sr-only">Delivery pincode</span>
          <input
            inputMode="numeric"
            autoComplete="postal-code"
            maxLength={6}
            value={pin}
            onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 6))}
            placeholder="Delivery pincode"
            className="field"
            aria-describedby="delivery-result"
          />
        </label>
        <button
          type="button"
          onClick={() => setLoc({ state: "explain" })}
          disabled={loc.state === "asking"}
          className="btn-outline shrink-0 px-3.5"
          aria-label="Use my location"
        >
          <LocateIcon className="h-5 w-5" />
          <span className="ml-1.5 hidden text-sm sm:inline">{loc.state === "asking" ? "Locating…" : "Use my location"}</span>
        </button>
      </div>

      {loc.state === "explain" && (
        <div className="mt-3 rounded-lg border border-gold/30 p-3 text-xs leading-relaxed text-cream/80">
          <p>
            Your browser will ask to share your location. We use it once, on this device, to estimate which of our stores is
            closest. It is not saved or sent to analytics.
          </p>
          <div className="mt-3 flex gap-2">
            <button type="button" className="btn-gold-sm" onClick={requestLocation}>Allow location</button>
            <button type="button" className="px-3 text-muted underline" onClick={() => setLoc({ state: "idle" })}>Cancel</button>
          </div>
        </div>
      )}
      {loc.state === "error" && <p className="mt-2 text-xs text-muted">{loc.message}</p>}
      {loc.state === "found" && (
        <div className="mt-3 space-y-2 text-xs text-cream/80">
          {locInfo?.ok ? (
            <p>
              Closest store to where you are now: <strong className="text-cream">{locInfo.branch.name}</strong>, about {locInfo.distanceKm} km in a
              straight line (approximate, not driving distance).
            </p>
          ) : (
            <p>{locInfo?.reason} Please enter your delivery pincode.</p>
          )}
          <fieldset className="space-y-1.5">
            <legend className="text-muted">Which location is your delivery address?</legend>
            <label className="flex items-center gap-2">
              <input type="radio" name="assign-mode" className="accent-gold" checked={mode === "pincode"} onChange={() => setMode("pincode")} />
              Use my delivery pincode
            </label>
            <label className="flex items-center gap-2">
              <input type="radio" name="assign-mode" className="accent-gold" checked={mode === "location"} onChange={() => setMode("location")} />
              Deliver to where I am now
            </label>
          </fieldset>
        </div>
      )}

      <div id="delivery-result" role="status" aria-live="polite">
        {pin.length > 0 && pin.length < 6 && <p className="mt-2 text-xs text-muted">Enter all 6 digits.</p>}
        {result?.status === "unsupported" && (
          <p className="mt-3 text-sm text-red-300">
            {result.message} Visit one of our stores or{" "}
            <a href={`https://wa.me/${site.whatsappNumber}`} className="underline" target="_blank" rel="noopener">message us</a>.
          </p>
        )}
        {(result?.status === "contact" || result?.status === "out_of_range") && (
          <div className="mt-3 text-sm">
            <p className="text-cream">{result.status === "contact" ? CONTACT_MESSAGE : result.message}</p>
            <p className="mt-1 text-xs text-muted">{result.reason}</p>
            <a
              href={`https://wa.me/${site.whatsappNumber}?text=${encodeURIComponent(`Hi AB Glow, do you deliver to pincode ${pin}?`)}`}
              target="_blank"
              rel="noopener"
              className="mt-2 inline-block text-gold underline"
            >
              Ask us on WhatsApp
            </a>
          </div>
        )}
        {result?.status === "ok" && (
          <div className="mt-3 space-y-1 text-sm">
            <p className="text-gold">{eta.sameDay ? eta.label : "Delivered tomorrow morning (order placed after the daily cut-off)"}</p>
            <p className="text-cream/80">
              {result.label}: {result.branch.name}
              {result.distanceKm !== undefined ? ` · about ${result.distanceKm} km (straight line, approximate)` : ""}
            </p>
            <p className="text-xs text-muted">
              Delivery {inr(store.settings.deliveryFee)} + cold pack {inr(store.settings.coldPackFee)}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
