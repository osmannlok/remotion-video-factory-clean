import React from "react";
import { Easing, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import type { TransitionType } from "../../core/schema";

/** Sahne girişi geçişi (sahne yerel karesine göre). */
export const TransitionIn: React.FC<{ type: TransitionType; frames?: number; children: React.ReactNode }> = ({ type, frames = 10, children }) => {
  const frame = useCurrentFrame();
  const { width } = useVideoConfig();
  const p = interpolate(frame, [0, frames], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.out(Easing.cubic) });
  let style: React.CSSProperties = { position: "absolute", inset: 0 };
  switch (type) {
    case "fade":
      style = { ...style, opacity: p };
      break;
    case "slide":
      style = { ...style, opacity: Math.min(1, p * 1.5), transform: `translateX(${(1 - p) * width * 0.18}px)` };
      break;
    case "wipe":
      style = { ...style, clipPath: `inset(0 ${(1 - p) * 100}% 0 0)` };
      break;
    case "zoom":
      style = { ...style, opacity: p, transform: `scale(${1.12 - 0.12 * p})` };
      break;
    default:
      break;
  }
  return <div style={style}>{children}</div>;
};
