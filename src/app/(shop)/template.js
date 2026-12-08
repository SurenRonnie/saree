"use client";

import { motion } from "motion/react";

// Each navigation: content rises in while a thin zari line sweeps across.
export default function Template({ children }) {
  return (
    <>
      <motion.div
        aria-hidden
        className="pointer-events-none fixed left-0 top-0 z-[150] h-[2px] w-full origin-left bg-gradient-to-r from-gold-600 via-[#f3dfa6] to-gold"
        initial={{ scaleX: 0, opacity: 1 }}
        animate={{ scaleX: 1, opacity: 0 }}
        transition={{ scaleX: { duration: 0.9, ease: [0.76, 0, 0.24, 1] }, opacity: { delay: 0.8, duration: 0.4 } }}
      />
      <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}>
        {children}
      </motion.div>
    </>
  );
}
