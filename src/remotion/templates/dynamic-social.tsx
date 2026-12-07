import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { AnimatedText } from "../components/AnimatedText";
import { FONT_SANS, type SceneProps, unit } from "../components/common";
import { BottomScrim, ProgressBar, TopScrim } from "../components/Overlays";
import { SceneBackground } from "../components/SceneBackground";
import { Subtitles } from "../components/Subtitles";
import { TransitionIn } from "../components/TransitionIn";

/** Dinamik sosyal medya: parlak renkler, zoom vuruşları, giriş flaşı, üst ilerleme çubuğu. */
export const DynamicSocial: React.FC<SceneProps> = ({ scene, settings, frames, width, height, index }) => {
  const u = unit(width, height);
  const f = useCurrentFrame();
  const flash = interpolate(f, [0, 5], [0.7, 0], { extrapolateRight: "clamp" });
  return (
    <TransitionIn type={scene.transition} frames={8}>
      <SceneBackground imageFile={scene.imageFile} animation={scene.animation} frames={frames} speed={Math.max(1.2, settings.speedFactor)} colors={["#7c3aed", "#f43f5e"]} filter="saturate(1.3) contrast(1.1)" />
      <TopScrim />
      <BottomScrim opacity={0.6} />
      <AbsoluteFill style={{ background: "#fff", opacity: flash }} />
      <ProgressBar frames={frames} color="#facc15" />
      <AbsoluteFill style={{ justifyContent: "flex-start", alignItems: "center", paddingTop: height * 0.12, paddingLeft: 60 * u, paddingRight: 60 * u }}>
        <div style={{ background: index % 2 ? "#facc15" : "#fff", padding: `${10 * u}px ${28 * u}px`, borderRadius: 18 * u, transform: `rotate(${index % 2 ? 2 : -2}deg)` }}>
          <AnimatedText text={scene.onScreenText} animation="word-reveal" style={{ fontFamily: FONT_SANS, fontWeight: 900, fontSize: 92 * u, color: "#111827", textAlign: "center", textTransform: "uppercase" }} />
        </div>
      </AbsoluteFill>
      <Subtitles cues={scene.subtitles} settings={settings} accent="#facc15" />
    </TransitionIn>
  );
};
