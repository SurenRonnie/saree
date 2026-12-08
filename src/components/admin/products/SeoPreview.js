"use client";

import { cn } from "@/lib/utils";

const HOST = (process.env.NEXT_PUBLIC_SITE_URL || process.env.NEXT_PUBLIC_STORE_ORIGIN || "https://varnam.in").replace(/^https?:\/\//, "").replace(/\/$/, "");

/** Compact Google result preview. `path` is the storefront path, e.g. "/product/ruby-red-kanjivaram". */
export function SeoPreview({ title, desc, path = "/", host = HOST }) {
  return (
    <div className="rounded-xl border border-line bg-ink p-3">
      <div className="a-label !mb-1.5 !text-[9.5px]">Search preview</div>
      <div className="truncate text-[11.5px] text-mute">
        {host}
        {path}
      </div>
      <div className={cn("truncate text-[15px] leading-snug text-[#1a0dab]", !title && "italic opacity-60")}>{title || "SEO title"}</div>
      <div className={cn("line-clamp-2 text-[12px] text-bone-2", !desc && "italic opacity-60")}>{desc || "Meta description shown under the title in Google results."}</div>
    </div>
  );
}

export default SeoPreview;
