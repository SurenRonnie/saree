import Image from "next/image";
import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto grid min-h-[90vh] max-w-6xl items-center gap-12 px-5 pt-[var(--header-h)] sm:px-10 md:grid-cols-2">
      <div>
        <p className="eyebrow">Error 404</p>
        <h1 className="mt-4 font-display text-6xl leading-[0.95] text-maroon sm:text-8xl">
          This thread
          <br />
          <em className="text-foil">came loose.</em>
        </h1>
        <p className="mt-6 max-w-md text-ink-60">The page you were looking for has been folded away. Let us take you back to the looms.</p>
        <div className="mt-10 flex flex-wrap gap-3">
          <Link href="/" className="btn-primary">
            Back home
          </Link>
          <Link href="/collections" className="btn-ghost">
            Shop all sarees
          </Link>
        </div>
      </div>
      <div className="relative mx-auto aspect-[3/4] w-full max-w-sm overflow-hidden rounded-t-full rounded-b-[32px]">
        <Image src="/images/photos/loom-hands.webp" alt="Weaver's hands at a handloom" fill sizes="384px" className="object-cover" />
      </div>
    </div>
  );
}
