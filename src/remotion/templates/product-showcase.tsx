import React from "react";
import { AbsoluteFill, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { AnimatedText } from "../components/AnimatedText";
import { FONT_SANS, type SceneProps, unit } from "../components/common";
import { SceneBackground } from "../components/SceneBackground";
import { Subtitles } from "../components/Subtitles";
import { TransitionIn } from "../components/TransitionIn";

/** Ürün vitrini: gradyan zemin, ortada yuvarlak görsel, başlık rozeti (pop-in). */
export const ProductShowcase: React.FC<SceneProps> = ({ scene, settings, frames, width, height }) => {
  const u = unit(width, height);
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pop = spring({ frame: f - 8, fps, config: { damping: 12, stiffness: 120 } });
  const portrait = height > width;
  const box = Math.min(width * 0.82, height * (portrait ? 0.45 : 0.7));
  return (
    <TransitionIn type={scene.transition}>
      <AbsoluteFill style={{ background: "radial-gradient(circle at 50% 40%, #334155 0%, #0f172a 70%)" }} />
      <div style={{ position: "absolute", left: (width - box) / 2, top: portrait ? height * 0.2 : (height - box) / 2 - 40 * u, width: box, height: box, boxShadow: "0 40px 90px rgba(0,0,0,.55)", borderRadius: 48 * u, overflow: "hidden", transform: `scale(${0.92 + 0.08 * pop})` }}>
        <SceneBackground imageFile={scene.imageFile} animation={scene.animation} frames={frames} speed={settings.speedFactor * 0.7} colors={["#475569", "#1e293b"]} radius={48 * u} />
      </div>
      <AbsoluteFill style={{ justifyContent: "flex-start", alignItems: "center", paddingTop: portrait ? height * 0.1 : 50 * u }}>
        <div style={{ background: "linear-gradient(90deg,#f59e0b,#f97316)", borderRadius: 999, padding: `${10 * u}px ${40 * u}px`, transform: `scale(${pop})` }}>
          <AnimatedText text={scene.onScreenText} animation="fade" style={{ fontFamily: FONT_SANS, fontWeight: 800, fontSize: 54 * u, color: "#fff" }} />
        </div>
      </AbsoluteFill>
      <Subtitles cues={scene.subtitles} settings={settings} accent="#fbbf24" />
    </TransitionIn>
  );
};
