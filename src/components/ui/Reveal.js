"use client";

import { motion } from "motion/react";

/** Fade-and-rise when scrolled into view. */
export default function Reveal({ children, className = "", delay = 0, y = 36, as = "div" }) {
  const M = motion[as] || motion.div;
  return (
    <M
      className={className}
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-10% 0px" }}
      transition={{ duration: 1.1, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </M>
  );
}

const line = {
  hidden: { y: "110%" },
  show: (i) => ({ y: "0%", transition: { duration: 1.2, delay: i * 0.09, ease: [0.22, 1, 0.36, 1] } }),
};

/**
 * Headline that reveals line-by-line from behind a mask.
 * The *parent* observes the viewport (masked children are clipped, so they can't observe themselves).
 */
export function LineReveal({ lines, className = "", as = "h2" }) {
  const Tag = motion[as] || motion.h2;
  return (
    <Tag className={className} initial="hidden" whileInView="show" viewport={{ once: true, margin: "-8% 0px" }}>
      {lines.map((l, i) => (
        <span key={i} className="line-mask">
          <motion.span custom={i} variants={line}>
            {l}
          </motion.span>
        </span>
      ))}
    </Tag>
  );
}
