import React from "react";
import { AbsoluteFill } from "remotion";
import { AnimatedText } from "../components/AnimatedText";
import { FONT_SANS, type SceneProps, unit } from "../components/common";
import { SceneBackground } from "../components/SceneBackground";
import { Subtitles } from "../components/Subtitles";
import { TransitionIn } from "../components/TransitionIn";

/** Eğitim: slayt düzeni, adım rozeti, başlık üstte, görsel çerçevede. */
export const Educational: React.FC<SceneProps> = ({ scene, settings, frames, width, height, index }) => {
  const u = unit(width, height);
  const portrait = height > width;
  return (
    <TransitionIn type={scene.transition}>
      <AbsoluteFill style={{ background: "#eff6ff" }} />
      <div style={{ position: "absolute", left: 60 * u, top: 70 * u, width: 120 * u, height: 120 * u, borderRadius: "50%", background: "#2563eb", color: "#fff", fontFamily: FONT_SANS, fontWeight: 900, fontSize: 70 * u, display: "flex", alignItems: "center", justifyContent: "center" }}>
        {index + 1}
      </div>
      <div style={{ position: "absolute", left: 210 * u, right: 60 * u, top: 70 * u, height: 120 * u, display: "flex", alignItems: "center" }}>
        <AnimatedText text={scene.onScreenText} animation="typewriter" style={{ fontFamily: FONT_SANS, fontWeight: 800, fontSize: 58 * u, color: "#1e3a8a", textAlign: "left" }} />
      </div>
      <div style={{ position: "absolute", left: 60 * u, right: 60 * u, top: 240 * u, height: portrait ? height * 0.46 : height * 0.55, border: `${10 * u}px solid #2563eb`, borderRadius: 32 * u, overflow: "hidden" }}>
        <SceneBackground imageFile={scene.imageFile} animation={scene.animation} frames={frames} speed={settings.speedFactor * 0.6} colors={["#bfdbfe", "#93c5fd"]} />
      </div>
      <Subtitles cues={scene.subtitles} settings={settings} accent="#fde047" />
    </TransitionIn>
  );
};
