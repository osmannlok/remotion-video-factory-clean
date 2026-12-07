import React from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { AnimatedText } from "../components/AnimatedText";
import { FONT_SANS, type SceneProps, unit } from "../components/common";
import { SceneBackground } from "../components/SceneBackground";
import { Subtitles } from "../components/Subtitles";
import { TransitionIn } from "../components/TransitionIn";

/** Hareketli grafik: dönen/ölçeklenen geometrik şekiller, daire maskesi içinde görsel. */
export const MotionGraphics: React.FC<SceneProps> = ({ scene, settings, frames, width, height, index }) => {
  const u = unit(width, height);
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s1 = spring({ frame: f, fps, config: { damping: 12 } });
  const s2 = spring({ frame: f - 6, fps, config: { damping: 14 } });
  const rot = interpolate(f, [0, frames], [0, 90 * settings.speedFactor]);
  const hue = (index * 55) % 360;
  const c1 = `hsl(${hue},85%,55%)`;
  const c2 = `hsl(${(hue + 60) % 360},85%,60%)`;
  const d = Math.min(width, height) * 0.72;
  return (
    <TransitionIn type={scene.transition}>
      <AbsoluteFill style={{ background: "#0b1020" }} />
      <div style={{ position: "absolute", left: -width * 0.2, top: -width * 0.2, width: width * 0.8, height: width * 0.8, borderRadius: "50%", background: c1, opacity: 0.35, transform: `scale(${s1})` }} />
      <div style={{ position: "absolute", right: -width * 0.15, bottom: height * 0.12, width: width * 0.6, height: width * 0.6, background: c2, opacity: 0.35, transform: `rotate(${rot}deg) scale(${s2})`, borderRadius: 40 * u }} />
      <div style={{ position: "absolute", left: (width - d) / 2, top: height * 0.2, width: d, height: d, borderRadius: "50%", overflow: "hidden", border: `${12 * u}px solid ${c2}`, transform: `scale(${s1}) rotate(${(1 - s1) * -30}deg)` }}>
        <SceneBackground imageFile={scene.imageFile} animation={scene.animation} frames={frames} speed={settings.speedFactor} colors={[c1, c2]} />
      </div>
      <AbsoluteFill style={{ justifyContent: "flex-start", alignItems: "center", paddingTop: height * 0.08 }}>
        <AnimatedText text={scene.onScreenText} animation="word-reveal" style={{ fontFamily: FONT_SANS, fontWeight: 900, fontSize: 84 * u, color: "#fff", textAlign: "center", padding: `0 ${60 * u}px`, textTransform: "uppercase" }} />
      </AbsoluteFill>
      <Subtitles cues={scene.subtitles} settings={settings} accent="#fde047" />
    </TransitionIn>
  );
};
