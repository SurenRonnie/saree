"use client";

import Image from "next/image";
import { AnimatePresence, motion } from "motion/react";
import { useStore } from "@/components/providers/StoreProvider";

export default function Toast() {
  const { toast, setToast, setDrawerOpen } = useStore();
  return (
    <div className="pointer-events-none fixed bottom-5 left-1/2 z-[99] -translate-x-1/2 sm:left-auto sm:right-6 sm:translate-x-0">
      <AnimatePresence>
        {toast ? (
          <motion.div
            key={toast.id}
            initial={{ y: 40, opacity: 0, scale: 0.95 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 20, opacity: 0 }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            className="pointer-events-auto flex w-[320px] items-center gap-3 rounded-2xl bg-white p-3 pr-4 shadow-[0_20px_50px_-20px_rgba(80,15,36,.45)] ring-1 ring-line"
          >
            {toast.image ? (
              <div className="relative h-14 w-11 shrink-0 rounded-lg bg-ivory">
                <Image src={toast.image} alt="" fill sizes="44px" className="object-contain p-0.5" />
              </div>
            ) : null}
            <div className="min-w-0 flex-1">
              <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-gold-600">{toast.title}</p>
              <p className="truncate font-display text-lg text-maroon">{toast.text}</p>
            </div>
            <button
              type="button"
              onClick={() => {
                setDrawerOpen(true);
                setToast(null);
              }}
              className="text-[10px] font-semibold uppercase tracking-[0.2em] text-maroon underline-offset-4 hover:underline"
            >
              View
            </button>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
