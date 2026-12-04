import Image from "next/image";
import Link from "next/link";

const TRUST = [
  ["Cash on Delivery", "Pay only when your saree arrives"],
  ["Silk Mark certified", "Government purity tag, every saree"],
  ["Insured shipping", "Free above ₹2,999, 3–7 days"],
  ["7-day returns", "Unworn, with the tag intact"],
];

export default function HeirloomCTA() {
  return (
    <section className="bg-paper px-3 pb-16 sm:px-6">
      <div className="relative overflow-hidden rounded-[32px]">
        <Image src="/images/photos/bride-wide.webp" alt="Bride in a maroon and gold saree" fill sizes="100vw" className="object-cover" style={{ objectPosition: "50% 30%" }} />
        <div className="absolute inset-0 bg-gradient-to-r from-paper via-paper/85 to-paper/10" />
        <div className="relative max-w-2xl px-8 py-24 sm:px-16 sm:py-32">
          <p className="eyebrow">Your next heirloom awaits</p>
          <h2 className="mt-5 font-display text-5xl leading-[1.0] text-maroon sm:text-7xl">
            Woven once.
            <br />
            <em className="text-gold-600">Worn for generations.</em>
          </h2>
          <p className="mt-6 max-w-md text-ink-60">Not sure which weave is yours? Our stylists in Kanchipuram will video-call you from the shop floor and unfold it for you.</p>
          <div className="mt-9 flex flex-wrap gap-3">
            <Link href="/collections" className="btn-primary">
              Shop all sarees
            </Link>
            <a href="https://wa.me/919840000000" target="_blank" rel="noreferrer" className="btn-ghost bg-white/60 backdrop-blur">
              Talk to a stylist
            </a>
          </div>
        </div>
      </div>
      <ul className="mx-auto mt-6 grid max-w-[1500px] grid-cols-2 gap-3 lg:grid-cols-4">
        {TRUST.map(([a, b]) => (
          <li key={a} className="flex items-start gap-4 rounded-[22px] bg-white p-6 ring-1 ring-line">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gold-100 text-gold-600">✦</span>
            <span>
              <span className="block font-display text-xl text-maroon">{a}</span>
              <span className="text-xs text-ink-60">{b}</span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
