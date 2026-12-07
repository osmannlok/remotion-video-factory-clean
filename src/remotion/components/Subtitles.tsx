import React from "react";
import { interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import type { Cue, Settings } from "../../core/schema";
import { computeSubtitleLayout } from "../../core/subtitleLayout";
import { FONT_SANS } from "./common";

/** Altyazı: yerleşim, kalite kontrolle AYNI computeSubtitleLayout fonksiyonundan gelir. */
export const Subtitles: React.FC<{ cues: Cue[]; settings: Settings; accent?: string }> = ({ cues, settings, accent = "#FFD43B" }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  if (!settings.subtitles.enabled) return null;
  const t = frame / fps;
  const cue = cues.find((c) => t >= c.start && t < c.end);
  if (!cue) return null;
  const L = computeSubtitleLayout(width, height, settings.subtitles.fontScale, settings.subtitles.position);
  const fade = Math.min(interpolate(t, [cue.start, cue.start + 0.12], [0, 1], { extrapolateRight: "clamp" }), interpolate(t, [cue.end - 0.08, cue.end], [1, 0], { extrapolateLeft: "clamp" }));

  const words = cue.text.split(" ");
  const total = words.reduce((a, w) => a + w.length + 1, 0);
  let acc = 0;
  const progress = (t - cue.start) / Math.max(0.01, cue.end - cue.start);

  const pos: React.CSSProperties =
    settings.subtitles.position === "center" ? { top: "50%", transform: "translateY(-50%)" }
    : settings.subtitles.position === "top" ? { top: L.topPx ?? 0 }
    : { bottom: L.bottomPx ?? 0 };

  return (
    <div style={{ position: "absolute", left: 0, right: 0, display: "flex", justifyContent: "center", opacity: fade, ...pos }}>
      <div
        style={{
          maxWidth: L.maxWidthPx, textAlign: "center", fontFamily: FONT_SANS, fontWeight: 800, fontSize: L.fontSize, lineHeight: L.lineHeight, color: "#fff",
          background: "rgba(0,0,0,0.45)", padding: `${L.fontSize * 0.25}px ${L.fontSize * 0.5}px`, borderRadius: L.fontSize * 0.3,
          textShadow: "0 2px 8px rgba(0,0,0,0.8)", wordBreak: "break-word",
        }}
      >
        {words.map((w, i) => {
          const start = acc / total;
          acc += w.length + 1;
          const active = settings.subtitles.highlight && progress >= start && progress < acc / total;
          return (
            <span key={i} style={{ color: active ? accent : "#fff" }}>
              {w}{i < words.length - 1 ? " " : ""}
            </span>
          );
        })}
      </div>
    </div>
  );
};
