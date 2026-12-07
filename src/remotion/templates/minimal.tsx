import React from "react";
import { AbsoluteFill } from "remotion";
import { AnimatedText } from "../components/AnimatedText";
import { FONT_SANS, type SceneProps, unit } from "../components/common";
import { SceneBackground } from "../components/SceneBackground";
import { Subtitles } from "../components/Subtitles";
import { TransitionIn } from "../components/TransitionIn";

/** Minimal: açık zemin, yuvarlak köşeli görsel kartı, ince başlık. */
export const Minimal: React.FC<SceneProps> = ({ scene, settings, frames, width, height }) => {
  const u = unit(width, height);
  const portrait = height > width;
  return (
    <TransitionIn type={scene.transition}>
      <AbsoluteFill style={{ background: "#f5f5f4" }} />
      <div style={{ position: "absolute", left: 80 * u, right: 80 * u, top: portrait ? 200 * u : 80 * u, height: portrait ? height * 0.5 : height * 0.62 }}>
        <SceneBackground imageFile={scene.imageFile} animation={scene.animation} frames={frames} speed={settings.speedFactor * 0.6} colors={["#e7e5e4", "#d6d3d1"]} radius={36 * u} />
      </div>
      <AbsoluteFill style={{ justifyContent: "flex-start", alignItems: "center", paddingTop: portrait ? 60 * u : height * 0.76 }}>
        <AnimatedText text={scene.onScreenText} animation="fade" delay={5} style={{ fontFamily: FONT_SANS, fontWeight: 300, fontSize: 64 * u, color: "#1c1917", letterSpacing: 2 * u, textAlign: "center" }} />
      </AbsoluteFill>
      <Subtitles cues={scene.subtitles} settings={{ ...settings }} accent="#fb923c" />
    </TransitionIn>
  );
};
