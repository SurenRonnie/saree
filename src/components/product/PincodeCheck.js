"use client";

import { useState } from "react";
import { addBusinessDays, formatDate } from "@/lib/format";

const METRO = ["11", "40", "56", "60", "50", "70", "41", "38", "30", "12", "20", "63"];

export default function PincodeCheck() {
  const [pin, setPin] = useState("");
  const [res, setRes] = useState(null);
  const check = (e) => {
    e.preventDefault();
    if (!/^[1-9]\d{5}$/.test(pin)) {
      setRes({ error: "Please enter a valid 6-digit pincode" });
      return;
    }
    const fast = METRO.includes(pin.slice(0, 2)) || pin.startsWith("6");
    const date = addBusinessDays(new Date(), fast ? 3 : 6);
    setRes({ date, fast });
  };
  return (
    <form onSubmit={check} className="rounded-2xl bg-white p-4 ring-1 ring-line">
      <p className="text-[10px] font-semibold uppercase tracking-[0.25em] text-ink-60">Delivery & Cash on Delivery</p>
      <div className="mt-3 flex gap-2">
        <input
          inputMode="numeric"
          maxLength={6}
          value={pin}
          onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))}
          placeholder="Enter pincode"
          className="field !rounded-full !py-2.5"
          aria-label="Pincode"
        />
        <button type="submit" className="rounded-full bg-maroon px-5 text-[10px] font-semibold uppercase tracking-[0.2em] text-ivory transition hover:bg-maroon-700">
          Check
        </button>
      </div>
      {res?.error ? <p className="mt-2 text-xs text-[#b4233c]">{res.error}</p> : null}
      {res?.date ? (
        <ul className="mt-3 space-y-1.5 text-xs text-ink">
          <li className="flex items-center gap-2">
            <span className="text-emerald">✓</span> Delivery by <b>{formatDate(res.date)}</b> {res.fast ? "· express" : ""}
          </li>
          <li className="flex items-center gap-2">
            <span className="text-emerald">✓</span> Cash on Delivery available
          </li>
          <li className="flex items-center gap-2">
            <span className="text-emerald">✓</span> Free insured shipping above ₹2,999
          </li>
        </ul>
      ) : null}
    </form>
  );
}
