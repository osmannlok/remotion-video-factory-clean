import React from "react";
import { AbsoluteFill } from "remotion";
import { AnimatedText } from "../components/AnimatedText";
import { FONT_SERIF, type SceneProps, unit } from "../components/common";
import { BottomScrim, Vignette } from "../components/Overlays";
import { SceneBackground } from "../components/SceneBackground";
import { Subtitles } from "../components/Subtitles";
import { TransitionIn } from "../components/TransitionIn";

/** Hikâye anlatımı: sıcak tonlar, bölüm etiketi, yumuşak yazı. */
export const Storytelling: React.FC<SceneProps> = ({ scene, settings, frames, width, height, index }) => {
  const u = unit(width, height);
  const roman = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"][index] ?? String(index + 1);
  return (
    <TransitionIn type={scene.transition} frames={14}>
      <SceneBackground imageFile={scene.imageFile} animation={scene.animation} frames={frames} speed={settings.speedFactor * 0.8} colors={["#3b1d0e", "#7c4a1d"]} filter="sepia(0.28) saturate(1.1) brightness(0.95)" />
      <Vignette strength={0.6} />
      <BottomScrim opacity={0.55} />
      <AbsoluteFill style={{ justifyContent: "flex-start", alignItems: "center", paddingTop: height * 0.1 }}>
        <div style={{ fontFamily: FONT_SERIF, fontSize: 36 * u, letterSpacing: 10 * u, color: "#fcd9a8" }}>— {roman} —</div>
        <AnimatedText text={scene.onScreenText} animation="fade" delay={8} style={{ fontFamily: FONT_SERIF, fontStyle: "italic", fontSize: 78 * u, color: "#fff7ed", textAlign: "center", padding: `0 ${60 * u}px`, marginTop: 14 * u, textShadow: "0 3px 20px rgba(0,0,0,.7)" }} />
      </AbsoluteFill>
      <Subtitles cues={scene.subtitles} settings={settings} accent="#fdba74" />
    </TransitionIn>
  );
};
