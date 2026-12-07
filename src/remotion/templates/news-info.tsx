import React from "react";
import { AbsoluteFill } from "remotion";
import { AnimatedText } from "../components/AnimatedText";
import { FONT_SANS, type SceneProps, unit } from "../components/common";
import { SceneBackground } from "../components/SceneBackground";
import { Subtitles } from "../components/Subtitles";
import { TransitionIn } from "../components/TransitionIn";

/** Haber/bilgi: kırmızı etiket, başlık şeridi, alt bilgi bandı. */
export const NewsInfo: React.FC<SceneProps> = ({ scene, settings, frames, width, height, index, total }) => {
  const u = unit(width, height);
  return (
    <TransitionIn type={scene.transition}>
      <SceneBackground imageFile={scene.imageFile} animation={scene.animation} frames={frames} speed={settings.speedFactor * 0.7} colors={["#0f172a", "#1d4ed8"]} />
      <div style={{ position: "absolute", left: 0, right: 0, top: height * 0.1, display: "flex", flexDirection: "column", gap: 0 }}>
        <div style={{ alignSelf: "flex-start", marginLeft: 50 * u, background: "#dc2626", color: "#fff", fontFamily: FONT_SANS, fontWeight: 900, fontSize: 34 * u, padding: `${8 * u}px ${24 * u}px`, letterSpacing: 4 * u }}>
          BİLGİ {index + 1}/{total}
        </div>
        <div style={{ background: "rgba(15,23,42,0.92)", padding: `${24 * u}px ${50 * u}px`, borderBottom: `${8 * u}px solid #dc2626` }}>
          <AnimatedText text={scene.onScreenText} animation="slide-up" style={{ fontFamily: FONT_SANS, fontWeight: 800, fontSize: 70 * u, color: "#fff", textAlign: "left" }} />
        </div>
      </div>
      <AbsoluteFill style={{ justifyContent: "flex-end" }}>
        <div style={{ height: 14 * u, background: "#dc2626" }} />
      </AbsoluteFill>
      <Subtitles cues={scene.subtitles} settings={settings} accent="#fca5a5" />
    </TransitionIn>
  );
};
