import React from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { AnimatedText } from "../components/AnimatedText";
import { BrandBackdrop } from "../components/brand/BrandBackdrop";
import { SceneVisual } from "../components/brand/SceneVisuals";
import { BRAND, BRAND_GRADIENT } from "../components/brand/theme";
import { FONT_SANS, FONT_SERIF, type SceneProps, unit } from "../components/common";
import { Grain, Vignette } from "../components/Overlays";
import { SceneBackground } from "../components/SceneBackground";
import { Subtitles } from "../components/Subtitles";
import { TransitionIn } from "../components/TransitionIn";

/**
 * Sinematik + marka estetiği: premium mor-fuşya gradyan, cam paneller,
 * sahneye özel dijital ajans kompozisyonları. Görsel yoksa bile canlı ve doludur.
 */
export const Cinematic: React.FC<SceneProps> = ({ scene, settings, frames, width, height, index, total }) => {
  const u = unit(width, height);
  const isHook = index === 0;
  const isCta = index === total - 1;
  const headingSize = scene.onScreenText.length > 26 ? 58 : scene.onScreenText.length > 18 ? 70 : 82;

  return (
    <TransitionIn type={scene.transition}>
      <BrandBackdrop frames={frames} speed={settings.speedFactor} />
      {scene.imageFile ? (
        <AbsoluteFill style={{ opacity: 0.5 }}>
          <SceneBackground imageFile={scene.imageFile} animation={scene.animation} frames={frames} speed={settings.speedFactor} colors={[BRAND.purple, BRAND.magenta]} filter="contrast(1.05) saturate(1.1)" />
        </AbsoluteFill>
      ) : (
        <SceneVisual index={index} frames={frames} width={width} height={height} />
      )}

      <Vignette strength={0.4} />
      <Grain opacity={0.05} />

      {isCta ? (
        <CtaScene scene={scene} u={u} width={width} height={height} />
      ) : (
        <div style={{ position: "absolute", top: height * 0.072, left: 0, right: 0, padding: `0 ${52 * u}px`, textAlign: "center", zIndex: 5 }}>
          {isHook ? (
            <HookHeading scene={scene} u={u} />
          ) : (
            <AnimatedText
              text={scene.onScreenText}
              animation="word-reveal"
              style={{
                fontFamily: FONT_SANS,
                fontWeight: 900,
                fontSize: headingSize * u,
                lineHeight: 1.04,
                letterSpacing: -0.5 * u,
                color: "#ffffff",
                textTransform: "uppercase",
                textShadow: `0 ${6 * u}px ${26 * u}px rgba(0,0,0,.65)`,
              }}
            />
          )}
        </div>
      )}

      <Subtitles cues={scene.subtitles} settings={settings} accent={BRAND.pink} />
    </TransitionIn>
  );
};

/* --------------------------- HOOK başlığı --------------------------- */
const HookHeading: React.FC<{ scene: SceneProps["scene"]; u: number }> = ({ scene, u }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame: f, fps, config: { damping: 13, stiffness: 190 } });
  const first = scene.onScreenText || "RAKİBİNİZ SİZDEN DAHA İYİ OLMAYABİLİR!";
  return (
    <div>
      <div
        style={{
          opacity: Math.min(1, s * 1.4),
          transform: `scale(${1.35 - 0.35 * s})`,
          fontFamily: FONT_SANS,
          fontWeight: 900,
          fontSize: 62 * u,
          lineHeight: 1.02,
          letterSpacing: -1 * u,
          color: "#fff",
          textTransform: "uppercase",
          textShadow: `0 ${8 * u}px ${30 * u}px rgba(0,0,0,.7)`,
        }}
      >
        {first}
      </div>
      <div
        style={{
          marginTop: 16 * u,
          opacity: interpolate(f, [10, 24], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }),
          transform: `translateY(${interpolate(f, [10, 24], [22 * u, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })}px)`,
          fontFamily: FONT_SANS,
          fontWeight: 800,
          fontSize: 36 * u,
          lineHeight: 1.16,
          color: "rgba(255,255,255,.94)",
          textTransform: "uppercase",
          textShadow: `0 ${4 * u}px ${18 * u}px rgba(0,0,0,.7)`,
        }}
      >
        AMA <span style={{ color: BRAND.pink, textShadow: `0 0 ${18 * u}px ${BRAND.magenta}` }}>MÜŞTERİLER</span> ONU TERCİH EDİYOR OLABİLİR.
      </div>
    </div>
  );
};

/* --------------------------- CTA kapanışı --------------------------- */
const CtaScene: React.FC<{ scene: SceneProps["scene"]; u: number; width: number; height: number }> = ({ scene, u, width, height }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s1 = spring({ frame: f, fps, config: { damping: 14, stiffness: 150 } });
  const s2 = spring({ frame: f - 14, fps, config: { damping: 14 } });
  const s3 = spring({ frame: f - 26, fps, config: { damping: 16 } });
  const ring = interpolate(f, [0, 120], [0, 1], { extrapolateRight: "clamp" });
  const brand = "OSMAN LÖK";
  const sub = "DİJİTAL ÇÖZÜMLER";
  return (
    <>
      {/* dekoratif halka */}
      <div style={{ position: "absolute", left: "50%", top: "46%", width: 720 * u, height: 720 * u, marginLeft: -360 * u, marginTop: -360 * u, borderRadius: "50%", border: `${2 * u}px solid rgba(255,255,255,.18)`, transform: `scale(${0.7 + 0.3 * ring})`, opacity: 0.6 }} />
      <div style={{ position: "absolute", left: "50%", top: "46%", width: 520 * u, height: 520 * u, marginLeft: -260 * u, marginTop: -260 * u, borderRadius: "50%", border: `${3 * u}px solid ${BRAND.magenta}`, opacity: 0.5, transform: `scale(${0.7 + 0.35 * ring})`, boxShadow: `0 0 ${40 * u}px ${BRAND.magenta}88` }} />

      <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", padding: `0 ${60 * u}px`, textAlign: "center" }}>
        <div style={{ transform: `translateY(-${40 * u}px)` }}>
          <div style={{ opacity: s1, transform: `scale(${0.85 + 0.15 * s1})`, fontFamily: FONT_SANS, fontWeight: 900, fontSize: 66 * u, lineHeight: 1.04, color: "#fff", textTransform: "uppercase", textShadow: `0 ${8 * u}px ${30 * u}px rgba(0,0,0,.7)` }}>
            {scene.onScreenText || "İŞLETMENİZİ DİJİTALE TAŞIYIN"}
          </div>

          <div style={{ marginTop: 26 * u, opacity: s2, transform: `translateY(${(1 - s2) * 26 * u}px)`, display: "inline-flex", alignItems: "center", gap: 12 * u, padding: `${14 * u}px ${30 * u}px`, borderRadius: 999, background: BRAND_GRADIENT, boxShadow: `0 ${12 * u}px ${34 * u}px ${BRAND.magenta}77` }}>
            <span style={{ fontFamily: FONT_SANS, fontWeight: 900, fontSize: 30 * u, color: "#fff", letterSpacing: 1 * u }}>DM'DEN WEB SİTESİ YAZIN.</span>
            <span style={{ fontFamily: FONT_SANS, fontWeight: 900, fontSize: 30 * u, color: "#fff" }}>➤</span>
          </div>

          <div style={{ marginTop: 40 * u, opacity: s3, transform: `translateY(${(1 - s3) * 22 * u}px)` }}>
            <div style={{ width: 90 * u, height: 3 * u, background: `linear-gradient(90deg, ${BRAND.purple}, ${BRAND.magenta})`, margin: `0 auto ${18 * u}px` }} />
            <div style={{ fontFamily: FONT_SERIF, fontWeight: 700, fontSize: 46 * u, color: "#fff", letterSpacing: 6 * u, textShadow: `0 0 ${22 * u}px ${BRAND.magenta}aa` }}>{brand}</div>
            <div style={{ marginTop: 6 * u, fontFamily: FONT_SANS, fontWeight: 700, fontSize: 22 * u, color: BRAND.lilac, letterSpacing: 8 * u }}>{sub}</div>
          </div>
        </div>
      </AbsoluteFill>
    </>
  );
};
