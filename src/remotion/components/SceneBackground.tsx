import React from "react";
import { AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame } from "remotion";
import type { AnimationType } from "../../core/schema";

export interface BgProps {
  imageFile: string | null;
  animation: AnimationType;
  frames: number;
  /** Animasyon hız çarpanı (settings.speedFactor) */
  speed?: number;
  colors?: [string, string];
  filter?: string;
  fit?: "cover" | "contain";
  radius?: number;
}

function motion(animation: AnimationType, t: number, speed: number) {
  const a = 0.14 * speed;
  switch (animation) {
    case "kenburns-in": return { scale: 1 + a * t, x: 0, y: 0 };
    case "kenburns-out": return { scale: 1 + a * (1 - t), x: 0, y: 0 };
    case "pan-left": return { scale: 1.18, x: (0.5 - t) * 6 * speed, y: 0 };
    case "pan-right": return { scale: 1.18, x: (t - 0.5) * 6 * speed, y: 0 };
    case "zoom-pulse": return { scale: 1.06 + 0.05 * speed * Math.sin(t * Math.PI * 4), x: 0, y: 0 };
    case "slow-drift": return { scale: 1.1, x: (t - 0.5) * 2.5 * speed, y: (0.5 - t) * 2 * speed };
    default: return { scale: 1, x: 0, y: 0 };
  }
}

/** Görsel (yoksa hareketli gradyan) + Ken Burns / pan animasyonları. */
export const SceneBackground: React.FC<BgProps> = ({ imageFile, animation, frames, speed = 1, colors = ["#0f172a", "#1e293b"], filter, fit = "cover", radius = 0 }) => {
  const frame = useCurrentFrame();
  const t = interpolate(frame, [0, Math.max(1, frames - 1)], [0, 1], { extrapolateRight: "clamp" });
  const m = motion(animation, t, speed);
  if (!imageFile) {
    const angle = 135 + t * 40 * speed;
    return <AbsoluteFill style={{ background: `linear-gradient(${angle}deg, ${colors[0]}, ${colors[1]})`, borderRadius: radius }} />;
  }
  return (
    <AbsoluteFill style={{ overflow: "hidden", borderRadius: radius }}>
      <Img
        src={staticFile(imageFile)}
        style={{ width: "100%", height: "100%", objectFit: fit, filter, transform: `translate(${m.x}%, ${m.y}%) scale(${m.scale})`, transformOrigin: "50% 50%" }}
      />
    </AbsoluteFill>
  );
};
