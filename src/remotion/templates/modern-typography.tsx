import React from "react";
import { AbsoluteFill } from "remotion";
import { AnimatedText } from "../components/AnimatedText";
import { FONT_SANS, type SceneProps, unit } from "../components/common";
import { SceneBackground } from "../components/SceneBackground";
import { Subtitles } from "../components/Subtitles";
import { TransitionIn } from "../components/TransitionIn";

const PALETTE: [string, string][] = [["#4f46e5", "#06b6d4"], ["#db2777", "#f97316"], ["#16a34a", "#0ea5e9"], ["#7c3aed", "#ec4899"]];

/** Modern tipografi: dev kinetik metin, renkli zemin, görsel çift tonlu arka plan. */
export const ModernTypography: React.FC<SceneProps> = ({ scene, settings, frames, width, height, index }) => {
  const u = unit(width, height);
  const colors = PALETTE[index % PALETTE.length];
  return (
    <TransitionIn type={scene.transition}>
      <SceneBackground imageFile={null} animation="slow-drift" frames={frames} speed={settings.speedFactor} colors={colors} />
      {scene.imageFile && (
        <AbsoluteFill style={{ opacity: 0.28, mixBlendMode: "multiply" }}>
          <SceneBackground imageFile={scene.imageFile} animation={scene.animation} frames={frames} speed={settings.speedFactor} filter="grayscale(1) contrast(1.2)" />
        </AbsoluteFill>
      )}
      <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", padding: 70 * u }}>
        <AnimatedText text={scene.onScreenText} animation={settings.textAnimation} style={{ fontFamily: FONT_SANS, fontWeight: 900, fontSize: 150 * u, lineHeight: 1.02, color: "#fff", textAlign: "center", textTransform: "uppercase", letterSpacing: -2 * u }} />
      </AbsoluteFill>
      <Subtitles cues={scene.subtitles} settings={settings} accent="#fef08a" />
    </TransitionIn>
  );
};
