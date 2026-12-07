import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";

export const Vignette: React.FC<{ strength?: number }> = ({ strength = 0.55 }) => (
  <AbsoluteFill style={{ background: `radial-gradient(ellipse at center, rgba(0,0,0,0) 45%, rgba(0,0,0,${strength}) 100%)` }} />
);

export const BottomScrim: React.FC<{ height?: string; opacity?: number }> = ({ height = "55%", opacity = 0.75 }) => (
  <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height, background: `linear-gradient(to top, rgba(0,0,0,${opacity}), rgba(0,0,0,0))` }} />
);

export const TopScrim: React.FC<{ height?: string; opacity?: number }> = ({ height = "35%", opacity = 0.6 }) => (
  <div style={{ position: "absolute", left: 0, right: 0, top: 0, height, background: `linear-gradient(to bottom, rgba(0,0,0,${opacity}), rgba(0,0,0,0))` }} />
);

export const ProgressBar: React.FC<{ frames: number; color: string; height?: number }> = ({ frames, color, height = 10 }) => {
  const f = useCurrentFrame();
  return <div style={{ position: "absolute", left: 0, top: 0, height, width: `${(f / Math.max(1, frames)) * 100}%`, background: color }} />;
};

export const Letterbox: React.FC<{ ratio?: number; width: number; height: number }> = ({ ratio = 2.2, width, height }) => {
  const f = useCurrentFrame();
  const bar = Math.max(0, (height - width / ratio) / 2);
  const h = interpolate(f, [0, 14], [0, bar], { extrapolateRight: "clamp" });
  return (
    <>
      <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: h, background: "#000" }} />
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: h, background: "#000" }} />
    </>
  );
};

/** Hafif film greni (CSS tabanlı, deterministik) */
export const Grain: React.FC<{ opacity?: number }> = ({ opacity = 0.06 }) => {
  const f = useCurrentFrame();
  const dx = (f * 37) % 200;
  const dy = (f * 53) % 200;
  return (
    <AbsoluteFill
      style={{
        opacity, mixBlendMode: "overlay",
        backgroundImage: "repeating-radial-gradient(circle at 17% 32%, #fff 0, #000 1px, transparent 2px, transparent 3px)",
        backgroundPosition: `${dx}px ${dy}px`, backgroundSize: "6px 6px",
      }}
    />
  );
};
