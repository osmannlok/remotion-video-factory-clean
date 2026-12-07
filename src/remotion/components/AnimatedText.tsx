import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import type { TextAnimation } from "../../core/schema";

export interface AnimatedTextProps {
  text: string;
  animation: TextAnimation;
  delay?: number;
  style?: React.CSSProperties;
  speed?: number;
}

/** Tipografi animasyonları: word-reveal, slide-up, typewriter, fade. */
export const AnimatedText: React.FC<AnimatedTextProps> = ({ text, animation, delay = 0, style, speed = 1 }) => {
  const frame = useCurrentFrame() - delay;
  const { fps } = useVideoConfig();
  const f = Math.max(0, frame) * speed;

  if (animation === "typewriter") {
    const n = Math.min(text.length, Math.floor(f / 1.6));
    return <div style={style}>{text.slice(0, n)}<span style={{ opacity: Math.floor(frame / 8) % 2 === 0 ? 1 : 0 }}>▏</span></div>;
  }
  if (animation === "word-reveal") {
    const words = text.split(" ");
    return (
      <div style={{ ...style, display: "flex", flexWrap: "wrap", justifyContent: style?.textAlign === "left" ? "flex-start" : "center", gap: "0 0.28em" }}>
        {words.map((w, i) => {
          const s = spring({ frame: f - i * 4, fps, config: { damping: 14, stiffness: 140 } });
          return (
            <span key={i} style={{ display: "inline-block", opacity: s, transform: `translateY(${(1 - s) * 40}px) scale(${0.9 + 0.1 * s})` }}>
              {w}
            </span>
          );
        })}
      </div>
    );
  }
  if (animation === "slide-up") {
    const s = spring({ frame: f, fps, config: { damping: 16, stiffness: 110 } });
    return <div style={{ ...style, opacity: s, transform: `translateY(${(1 - s) * 60}px)` }}>{text}</div>;
  }
  const o = interpolate(f, [0, 14], [0, 1], { extrapolateRight: "clamp" });
  return <div style={{ ...style, opacity: o }}>{text}</div>;
};
