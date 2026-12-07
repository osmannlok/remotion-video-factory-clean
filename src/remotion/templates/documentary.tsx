import React from "react";
import { AbsoluteFill } from "remotion";
import { AnimatedText } from "../components/AnimatedText";
import { FONT_SANS, type SceneProps, unit } from "../components/common";
import { BottomScrim, Grain } from "../components/Overlays";
import { SceneBackground } from "../components/SceneBackground";
import { Subtitles } from "../components/Subtitles";
import { TransitionIn } from "../components/TransitionIn";

/** Belgesel: doğal renk, sol üst başlık etiketi, ince grenlik. */
export const Documentary: React.FC<SceneProps> = ({ scene, settings, frames, width, height, index, total }) => {
  const u = unit(width, height);
  return (
    <TransitionIn type={scene.transition}>
      <SceneBackground imageFile={scene.imageFile} animation={scene.animation} frames={frames} speed={settings.speedFactor} colors={["#1c1917", "#44403c"]} filter="saturate(0.85) contrast(1.05)" />
      <BottomScrim opacity={0.6} />
      <Grain />
      <AbsoluteFill style={{ padding: 70 * u, justifyContent: "flex-start", alignItems: "flex-start" }}>
        <div style={{ borderLeft: `${8 * u}px solid #e7e5e4`, paddingLeft: 24 * u, fontFamily: FONT_SANS }}>
          <div style={{ fontSize: 26 * u, letterSpacing: 6 * u, color: "#d6d3d1", textTransform: "uppercase" }}>{`BÖLÜM ${index + 1} / ${total}`}</div>
          <AnimatedText text={scene.onScreenText} animation="slide-up" delay={4} style={{ fontSize: 64 * u, fontWeight: 700, color: "#fafaf9", marginTop: 8 * u, textAlign: "left", textShadow: "0 2px 14px rgba(0,0,0,.7)" }} />
        </div>
      </AbsoluteFill>
      <Subtitles cues={scene.subtitles} settings={settings} accent="#fde68a" />
    </TransitionIn>
  );
};
