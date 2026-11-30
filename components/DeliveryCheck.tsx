"use client";

import { useState } from "react";
import { site } from "@/config/site";
import { deliveryEta, nearestBranch, resolveDelivery, type DeliveryResult } from "@/lib/delivery";
import { inr } from "@/lib/format";
import { LocateIcon } from "./Icons";

export type DeliveryState = { pincode: string; result: DeliveryResult | null; coords: { lat: number; lng: number } | null };

/**
 * Pincode check with optional geolocation. Location is requested only when the
 * user taps the button; we explain why first and fall back to typing on failure.
 */
export function DeliveryCheck({
  initialPincode = "",
  onChange,
  compact = false,
}: {
  initialPincode?: string;
  onChange?: (s: DeliveryState) => void;
  compact?: boolean;
}) {
  const [pin, setPin] = useState(initialPincode);
  const [result, setResult] = useState<DeliveryResult | null>(initialPincode.length === 6 ? resolveDelivery(initialPincode) : null);
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [locMsg, setLocMsg] = useState("");
  const [asking, setAsking] = useState(false);

  function check(p: string, c = coords) {
    const r = p.length === 6 ? resolveDelivery(p, c) : null;
    setResult(r);
    onChange?.({ pincode: p, result: r, coords: c });
  }

  function useLocation() {
    if (!("geolocation" in navigator)) {
      setLocMsg("Location is not available on this device. Please type your pincode.");
      return;
    }
    setAsking(true);
    setLocMsg("Your browser will ask to share your location. We use it only to find your nearest store and never save it.");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setAsking(false);
        const c = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setCoords(c);
        const near = nearestBranch(c);
        setLocMsg(
          near
            ? `Nearest store: ${near.branch.name} (${near.km.toFixed(1)} km). Please confirm your pincode below.`
            : "Location found. Please confirm your pincode below so we can assign your store.",
        );
        check(pin, c);
      },
      () => {
        setAsking(false);
        setLocMsg("We could not get your location. No problem, just type your pincode.");
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 600000 },
    );
  }

  const eta = deliveryEta();

  return (
    <div className={compact ? "" : "rounded-xl border border-white/10 bg-ink2 p-5"}>
      {!compact && <p className="eyebrow">Check same-day delivery</p>}
      <div className="mt-3 flex gap-2">
        <label className="flex-1">
          <span className="sr-only">Pincode</span>
          <input
            inputMode="numeric"
            autoComplete="postal-code"
            maxLength={6}
            value={pin}
            onChange={(e) => {
              const v = e.target.value.replace(/\D/g, "");
              setPin(v);
              check(v);
            }}
            placeholder="Enter 6-digit pincode"
            className="field"
          />
        </label>
        <button type="button" onClick={useLocation} disabled={asking} className="btn-outline shrink-0 px-3.5" aria-label="Use my location">
          <LocateIcon className="h-5 w-5" />
          <span className="ml-1.5 hidden text-sm sm:inline">{asking ? "Locating…" : "Use my location"}</span>
        </button>
      </div>
      {locMsg && <p className="mt-2 text-xs text-muted">{locMsg}</p>}
      {result && !result.ok && (
        <p className="mt-3 text-sm text-red-300" role="status">
          Not delivering here yet. Visit one of our stores or{" "}
          <a href={`https://wa.me/${site.whatsappNumber}`} className="underline" target="_blank" rel="noopener">message us</a>.
        </p>
      )}
      {result?.ok && (
        <div className="mt-3 space-y-1 text-sm" role="status">
          <p className="text-gold">{eta.sameDay ? eta.label : eta.label + " (order placed after 6 PM)"}</p>
          <p className="text-cream/75">
            From our {result.branch.name} store{result.distanceKm ? ` · ${result.distanceKm} km` : ""} · Delivery {inr(site.delivery.fee)} + cold pack {inr(site.delivery.coldPackFee)}
          </p>
        </div>
      )}
    </div>
  );
}
