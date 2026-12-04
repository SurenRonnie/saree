"use client";

import { useRef, useState } from "react";

/** Circular magnifier that follows the cursor — inspect zari and weave like with a jeweller's loupe. */
export default function Loupe({ src, zoom = 2.6, size = 190, className = "", children, contain = false }) {
  const ref = useRef(null);
  const [st, setSt] = useState(null);
  const move = (e) => {
    const r = ref.current.getBoundingClientRect();
    const x = e.clientX - r.left;
    const y = e.clientY - r.top;
    setSt({ x, y, w: r.width, h: r.height });
  };
  return (
    <div
      ref={ref}
      className={`relative ${className}`}
      onPointerMove={(e) => e.pointerType === "mouse" && move(e)}
      onPointerLeave={() => setSt(null)}
     
    >
      {children}
      {st ? (
        <div
          className="pointer-events-none absolute z-20 rounded-full border-2 border-white shadow-[0_20px_50px_-10px_rgba(0,0,0,.45),inset_0_0_0_1px_rgba(197,160,89,.8)]"
          style={{
            width: size,
            height: size,
            left: st.x - size / 2,
            top: st.y - size / 2,
            backgroundImage: `url(${src})`,
            backgroundRepeat: "no-repeat",
            backgroundColor: contain ? "#f8f2e6" : undefined,
            backgroundSize: `${st.w * zoom}px ${st.h * zoom}px`,
            backgroundPosition: `${-(st.x * zoom - size / 2)}px ${-(st.y * zoom - size / 2)}px`,
          }}
        />
      ) : null}
    </div>
  );
}
