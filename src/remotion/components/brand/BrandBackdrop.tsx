import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { BRAND } from "./theme";

/**
 * Markaya özel sinematik zemin: canlı mor-fuşya gradyan + ışık küreleri + ince ızgara.
 * Kasıtlı olarak "siyah ekran" algılanmayacak kadar parlak alanlar içerir.
 */
export const BrandBackdrop: React.FC<{ frames: number; speed?: number }> = ({ frames, speed = 1 }) => {
  const frame = useCurrentFrame();
  const t = interpolate(frame, [0, Math.max(1, frames - 1)], [0, 1], { extrapolateRight: "clamp" });
  const drift = Math.sin(t * Math.PI * 2) * 46 * speed;
  const drift2 = Math.cos(t * Math.PI * 2) * 38 * speed;
  return (
    <AbsoluteFill
      style={{
        background: `linear-gradient(155deg, ${BRAND.purple} 0%, #4a1a5c 26%, ${BRAND.ink} 52%, #35103f 74%, ${BRAND.magenta} 100%)`,
        overflow: "hidden",
      }}
    >
      <AbsoluteFill
        style={{
          backgroundImage:
            "linear-gradient(rgba(255,255,255,.055) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.055) 1px, transparent 1px)",
          backgroundSize: "84px 84px",
          opacity: 0.55,
        }}
      />
      <div
        style={{
          position: "absolute",
          width: 660,
          height: 660,
          left: -190 + drift,
          top: 90 - drift2,
          borderRadius: "50%",
          background: `radial-gradient(circle, ${BRAND.magenta}dd 0%, transparent 66%)`,
          filter: "blur(12px)",
          opacity: 0.9,
        }}
      />
      <div
        style={{
          position: "absolute",
          width: 820,
          height: 820,
          right: -300 - drift,
          bottom: -160 + drift2,
          borderRadius: "50%",
          background: "radial-gradient(circle, #9b5cffbb 0%, transparent 66%)",
          filter: "blur(12px)",
          opacity: 0.9,
        }}
      />
      <div
        style={{
          position: "absolute",
          width: 420,
          height: 420,
          left: "62%",
          top: "8%",
          borderRadius: "50%",
          background: `radial-gradient(circle, ${BRAND.pink}88 0%, transparent 68%)`,
          filter: "blur(16px)",
          opacity: 0.7,
        }}
      />
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 46%, rgba(16,13,22,0) 34%, rgba(16,13,22,.42) 80%, rgba(16,13,22,.62) 100%)" }} />
    </AbsoluteFill>
  );
};
