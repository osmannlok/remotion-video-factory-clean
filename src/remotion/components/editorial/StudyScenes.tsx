import React from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { FONT_SANS } from "../common";
import { EDIT, PAPER_GRAIN } from "./theme";

const clamp = { extrapolateLeft: "clamp" as const, extrapolateRight: "clamp" as const };

/* ----------------------------- ortak katmanlar ----------------------------- */

/** İnce kağıt dokusu + kenarlarda yumuşak ışık. */
export const PaperTexture: React.FC<{ opacity?: number; u: number }> = ({ opacity = 0.5, u }) => (
  <>
    <AbsoluteFill style={{ backgroundImage: PAPER_GRAIN, backgroundSize: `${220 * u}px ${220 * u}px`, opacity, mixBlendMode: "multiply" }} />
    <AbsoluteFill style={{ background: `radial-gradient(120% 80% at 50% 40%, rgba(255,255,255,0) 45%, rgba(120,104,78,.14) 100%)` }} />
  </>
);

/** Sığ alan derinliği: kenarları zemine doğru yumuşakça eritir. */
const DofEdges: React.FC<{ u: number; color: string }> = ({ u, color }) => (
  <>
    <div style={{ position: "absolute", left: -40 * u, right: -40 * u, top: -40 * u, height: 260 * u, background: `linear-gradient(to bottom, ${color} 0%, rgba(245,241,232,0) 100%)` }} />
    <div style={{ position: "absolute", left: -40 * u, right: -40 * u, bottom: -40 * u, height: 320 * u, background: `linear-gradient(to top, ${color} 0%, rgba(232,223,208,0) 100%)` }} />
  </>
);

const Bokeh: React.FC<{ u: number; x: number; y: number; size: number; color: string; opacity: number }> = ({ u, x, y, size, color, opacity }) => (
  <div
    style={{
      position: "absolute",
      left: `${x}%`,
      top: `${y}%`,
      width: size * u,
      height: size * u,
      borderRadius: "50%",
      background: `radial-gradient(circle at 38% 34%, ${color} 0%, rgba(255,255,255,0) 70%)`,
      opacity,
      filter: `blur(${10 * u}px)`,
    }}
  />
);

/* ------------------------------- 0 · DEFTER ------------------------------- */

const Notebook: React.FC<{ u: number; width: number; height: number }> = ({ u, width, height }) => {
  const f = useCurrentFrame();
  const dr = interpolate(f, [0, 150], [0, 1], clamp);
  return (
    <AbsoluteFill style={{ background: `linear-gradient(140deg, #EFE7D7 0%, ${EDIT.cream} 55%, #E4D9C6 100%)`, overflow: "hidden" }}>
      {/* eğik kağıt */}
      <div
        style={{
          position: "absolute",
          left: "-12%",
          top: "-14%",
          width: "124%",
          height: "128%",
          transform: `rotate(-6deg) scale(${1.02 + 0.05 * dr})`,
          transformOrigin: "70% 30%",
          background: `linear-gradient(165deg, ${EDIT.paper} 0%, #F7F2E7 60%, #F1EADB 100%)`,
          boxShadow: `inset 0 0 ${120 * u}px rgba(120,100,70,.16)`,
        }}
      >
        {/* çizgiler */}
        <div
          style={{
            position: "absolute",
            inset: 0,
            backgroundImage: `repeating-linear-gradient(180deg, rgba(52,58,54,0) 0 ${58 * u}px, rgba(52,58,54,.11) ${58 * u}px ${59.5 * u}px)`,
          }}
        />
        {/* kenar boşluğu çizgisi */}
        <div style={{ position: "absolute", left: "13%", top: 0, bottom: 0, width: 1.5 * u, background: "rgba(165,181,154,.55)" }} />
        <div style={{ position: "absolute", left: "12.2%", top: 0, bottom: 0, width: 1 * u, background: "rgba(217,138,85,.22)" }} />

        {/* el yazısı */}
        <svg viewBox="0 0 1080 1920" style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }} fill="none">
          <g stroke={EDIT.charcoal} strokeOpacity="0.34" strokeWidth={2.4 * u} strokeLinecap="round">
            <path d="M180 300 q42 -26 78 -2 t74 6 t80 -8" />
            <path d="M188 352 q36 -18 66 2 t70 4 t64 -6" />
            <path d="M186 404 q50 -22 92 0 t88 -4" />
            <path d="M184 470 q30 -14 54 2 t58 4" />
            <path d="M186 522 q64 -26 118 0 t96 -8 t72 6" />
            <path d="M188 574 q26 -12 44 4" />
            <path d="M188 660 q70 -28 128 2 t92 -6" />
            <path d="M186 712 q40 -18 72 0" />
            <path d="M186 764 q84 -32 150 2 t104 -8" />
            <path d="M188 816 q22 -10 38 2" />
          </g>
          {/* daire içine alınmış not */}
          <ellipse cx="470" cy="622" rx="92" ry="46" stroke={EDIT.sageDeep} strokeWidth={3 * u} strokeOpacity="0.75" fill="none" transform="rotate(-3 470 622)" />
          <path d="M300 940 q60 -20 120 0" stroke={EDIT.charcoal} strokeOpacity="0.35" strokeWidth={3 * u} strokeLinecap="round" />
          <path d="M300 992 q96 -26 178 0" stroke={EDIT.charcoal} strokeOpacity="0.35" strokeWidth={3 * u} strokeLinecap="round" />
        </svg>
      </div>

      {/* kalem */}
      <div
        style={{
          position: "absolute",
          left: "58%",
          top: "52%",
          width: 26 * u,
          height: 640 * u,
          borderRadius: 13 * u,
          transform: `rotate(24deg) translateY(${-6 * u + dr * 10 * u}px)`,
          background: `linear-gradient(90deg, ${EDIT.charcoalSoft} 0%, #5C645C 38%, ${EDIT.sageDeep} 52%, ${EDIT.charcoal} 100%)`,
          boxShadow: `0 ${18 * u}px ${40 * u}px rgba(52,58,54,.28)`,
        }}
      >
        <div style={{ position: "absolute", left: 0, right: 0, top: -34 * u, height: 34 * u, background: `linear-gradient(90deg, ${EDIT.charcoal}, #4A524C)`, clipPath: "polygon(0 100%, 100% 100%, 50% 0)" }} />
        <div style={{ position: "absolute", left: 6 * u, right: 6 * u, top: 78 * u, height: 5 * u, background: "rgba(245,241,232,.7)", borderRadius: 3 * u }} />
      </div>

      {/* sıcak ışık */}
      <AbsoluteFill style={{ background: `radial-gradient(70% 45% at 82% 8%, rgba(255,250,236,.95) 0%, rgba(255,250,236,0) 70%)` }} />
      <Bokeh u={u} x={6} y={4} size={280} color="#fffef8" opacity={0.55} />
      <Bokeh u={u} x={22} y={-4} size={180} color="#fdf6e6" opacity={0.4} />
      <DofEdges u={u} color="rgba(240,232,215,.95)" />
      <PaperTexture u={u} opacity={0.35} />
      <div style={{ position: "absolute", inset: 0, background: "linear-gradient(200deg, rgba(52,58,54,.10) 0%, rgba(52,58,54,0) 40%)" }} />

      {/* kamera kayması */}
      <div style={{ position: "absolute", inset: 0, boxShadow: `inset 0 0 ${160 * u}px rgba(90,74,54,.18)` }} />
    </AbsoluteFill>
  );
};

/* ------------------------------ 1 · TABLET ------------------------------- */

const ScheduleBlock: React.FC<{ u: number; w: number; tone: "sage" | "beige" | "charcoal" | "outline"; label?: string; delay: number }> = ({ u, w, tone, label, delay }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame: f - delay, fps, config: { damping: 20, stiffness: 90 } });
  const bg = tone === "sage" ? EDIT.sage : tone === "beige" ? EDIT.beige : tone === "charcoal" ? EDIT.charcoal : "rgba(245,241,232,0)";
  return (
    <div
      style={{
        width: "100%",
        height: `${w * u}px`,
        borderRadius: 10 * u,
        background: bg,
        border: tone === "outline" ? `${2 * u}px dashed rgba(52,58,54,.28)` : "none",
        display: "flex",
        alignItems: "flex-end",
        padding: `${8 * u}px ${9 * u}px`,
        opacity: s,
        transform: `translateY(${(1 - s) * 14 * u}px) scale(${0.94 + 0.06 * s})`,
        boxSizing: "border-box",
      }}
    >
      {label ? <span style={{ fontFamily: FONT_SANS, fontWeight: 700, fontSize: 13 * u, letterSpacing: 0.6 * u, color: tone === "charcoal" ? EDIT.cream : "rgba(52,58,54,.62)" }}>{label}</span> : null}
    </div>
  );
};

const Tablet: React.FC<{ u: number }> = ({ u }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame: f - 4, fps, config: { damping: 18, stiffness: 80 } });
  const tilt = interpolate(f, [0, 160], [-4.5, -2.2], clamp);
  return (
    <AbsoluteFill style={{ background: `linear-gradient(160deg, #FBF7EE 0%, ${EDIT.cream} 46%, #EBE2D2 100%)`, overflow: "hidden" }}>
      {/* pencere ışığı */}
      <div style={{ position: "absolute", right: "-16%", top: "-22%", width: "62%", height: "78%", transform: "rotate(14deg)", background: "linear-gradient(150deg, rgba(255,253,244,.98), rgba(255,250,236,0))", filter: `blur(${26 * u}px)` }} />
      {/* masa yüzeyi */}
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: "46%", background: `linear-gradient(to bottom, rgba(232,223,208,0) 0%, ${EDIT.beigeDeep} 26%, #CFC1A9 100%)` }} />

      {/* tablet gölgesi */}
      <div style={{ position: "absolute", left: "11%", right: "11%", bottom: "36%", height: 54 * u, background: "rgba(60,48,32,.30)", filter: `blur(${24 * u}px)`, borderRadius: "50%" }} />

      {/* tablet */}
      <div
        style={{
          position: "absolute",
          left: "7%",
          width: "86%",
          top: "23%",
          transform: `rotate(${tilt}deg) scale(${0.9 + 0.1 * s}) translateY(${(1 - s) * 40 * u}px)`,
          opacity: Math.min(1, s * 1.5),
          borderRadius: 28 * u,
          padding: 17 * u,
          background: `linear-gradient(150deg, #3E453F 0%, ${EDIT.charcoal} 60%, #2B302C 100%)`,
          boxShadow: `0 ${34 * u}px ${70 * u}px rgba(52,58,54,.34), inset 0 0 0 ${1.5 * u}px rgba(255,255,255,.10)`,
        }}
      >
        <div style={{ borderRadius: 15 * u, background: `linear-gradient(170deg, #FDFAF2, #F4EDDF)`, padding: `${26 * u}px ${26 * u}px ${30 * u}px`, boxSizing: "border-box" }}>
          <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between" }}>
            <span style={{ fontFamily: FONT_SANS, fontWeight: 800, fontSize: 17 * u, letterSpacing: 3.4 * u, color: EDIT.charcoal }}>BU HAFTA</span>
            <span style={{ fontFamily: FONT_SANS, fontWeight: 700, fontSize: 13 * u, letterSpacing: 1.2 * u, color: "rgba(52,58,54,.45)" }}>ÇALIŞMA PLANI</span>
          </div>
          <div style={{ marginTop: 20 * u, display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: 9 * u }}>
            {["P", "S", "Ç", "P", "C"].map((d, i) => (
              <span key={i} style={{ fontFamily: FONT_SANS, fontWeight: 700, fontSize: 12 * u, color: "rgba(52,58,54,.40)", textAlign: "center" }}>{d}</span>
            ))}
          </div>
          <div style={{ marginTop: 7 * u, display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: 9 * u }}>
            {[
              ["sage", "beige", "outline", "sage", "beige"],
              ["beige", "charcoal", "sage", "outline", "sage"],
              ["outline", "sage", "beige", "sage", "charcoal"],
            ].map((row, r) =>
              row.map((tone, c) => (
                <ScheduleBlock key={`${r}-${c}`} u={u} w={72} tone={tone as "sage" | "beige" | "charcoal" | "outline"} label={r === 0 ? "2h" : ""} delay={10 + r * 5 + c * 2} />
              )),
            )}
          </div>
          <div style={{ marginTop: 22 * u, display: "flex", alignItems: "center", gap: 9 * u }}>
            <div style={{ height: 1.5 * u, width: 132 * u, background: EDIT.sageDeep, opacity: 0.75 }} />
            <div style={{ height: 1.5 * u, flex: 1, background: "rgba(52,58,54,.14)" }} />
            <span style={{ fontFamily: FONT_SANS, fontWeight: 700, fontSize: 11 * u, letterSpacing: 1.5 * u, color: "rgba(52,58,54,.45)" }}>HER SEFERİNDE BİR SAYFA</span>
          </div>
        </div>
      </div>

      <div style={{ position: "absolute", right: "8%", top: "65%", width: 170 * u, height: 118 * u, transform: "rotate(4deg)" }}>
        {[0, 1, 2].map((i) => (
          <div key={i} style={{ position: "absolute", left: i * 5 * u, top: i * 7 * u, width: "100%", height: "100%", background: i === 2 ? EDIT.paper : "#EFE7D6", boxShadow: `0 ${6 * u}px ${12 * u}px rgba(90,74,54,.18)` }}>
            {i === 2
              ? [0, 1, 2].map((k) => (
                  <div key={k} style={{ position: "absolute", left: "12%", right: "16%", top: `${26 + k * 18}%`, height: 1.5 * u, background: "rgba(52,58,54,.18)" }} />
                ))
              : null}
          </div>
        ))}
      </div>

      {/* yapışkan not */}
      <div
        style={{
          position: "absolute",
          right: "12%",
          top: "13%",
          width: 176 * u,
          padding: `${16 * u}px ${16 * u}px ${20 * u}px`,
          background: `linear-gradient(160deg, #F3E6C9, ${EDIT.beige})`,
          transform: `rotate(5deg) translateY(${Math.sin(f / 26) * 3 * u}px)`,
          boxShadow: `0 ${14 * u}px ${30 * u}px rgba(90,74,54,.24)`,
        }}
      >
        <div style={{ height: 2 * u, width: 60 * u, background: "rgba(52,58,54,.35)", marginBottom: 9 * u }} />
        <div style={{ height: 2 * u, width: 104 * u, background: "rgba(52,58,54,.25)", marginBottom: 9 * u }} />
        <div style={{ height: 2 * u, width: 78 * u, background: "rgba(52,58,54,.2)" }} />
      </div>

      <Bokeh u={u} x={-6} y={12} size={260} color="#fffdf4" opacity={0.5} />
      <DofEdges u={u} color="rgba(246,240,229,.95)" />
      <PaperTexture u={u} opacity={0.3} />
    </AbsoluteFill>
  );
};

/* ------------------------- 2 · ZOR SORU / SIRT --------------------------- */

const HardQuestion: React.FC<{ u: number }> = ({ u }) => {
  const f = useCurrentFrame();
  const breathe = Math.sin(f / 40) * 1.5 * u;
  return (
    <AbsoluteFill style={{ background: `linear-gradient(165deg, #FCF8EF 0%, ${EDIT.cream} 50%, #E7DCC9 100%)`, overflow: "hidden" }}>
      {/* pencere ışığı */}
      <div style={{ position: "absolute", right: "-14%", top: "-18%", width: "66%", height: "78%", transform: "rotate(12deg)", background: "linear-gradient(170deg, rgba(255,252,240,.98), rgba(255,250,235,0) 78%)", filter: `blur(${26 * u}px)` }} />
      <div style={{ position: "absolute", right: "4%", top: "10%", width: "30%", height: "30%", border: `${2 * u}px solid rgba(52,58,54,.10)`, transform: "rotate(-2deg)" }} />
      {/* bitki gölgesi */}
      <div style={{ position: "absolute", left: "2%", bottom: "18%", width: "26%", height: "30%", opacity: 0.14, filter: `blur(${10 * u}px)`, transform: "rotate(-6deg)" }}>
        {[0, 1, 2, 3].map((i) => (
          <div key={i} style={{ position: "absolute", left: `${i * 16}%`, bottom: 0, width: 30 * u, height: (110 + i * 40) * u, borderRadius: "50% 50% 40% 40%", background: EDIT.sageDeep, transform: `rotate(${-22 + i * 14}deg)`, transformOrigin: "bottom center" }} />
        ))}
      </div>

      {/* öğrenci — sığ alan derinliğinde, kadraja taşan sırt silueti */}
      <div style={{ position: "absolute", left: "34%", top: "36%", width: 820 * u, height: 1000 * u, opacity: 0.92, filter: `blur(${9 * u}px)`, transform: "rotate(-2deg)" }}>
        <svg viewBox="0 0 820 1000" style={{ width: "100%", height: "100%" }}>
          <defs>
            <linearGradient id="fig" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#5C645C" />
              <stop offset="52%" stopColor={EDIT.charcoal} />
              <stop offset="100%" stopColor="#20251F" />
            </linearGradient>
            <radialGradient id="rim" cx="0.3" cy="0.18" r="0.55">
              <stop offset="0%" stopColor={EDIT.sageSoft} stopOpacity="0.55" />
              <stop offset="100%" stopColor={EDIT.sageSoft} stopOpacity="0" />
            </radialGradient>
          </defs>
          <path
            d="M410 120c96 0 168 74 168 176 0 62-24 112-62 144 42 14 78 30 116 54 74 46 118 122 132 224l14 282H42l14-282c14-102 58-178 132-224 38-24 74-40 116-54-38-32-62-82-62-144 0-102 72-176 168-176Z"
            fill="url(#fig)"
          />
          <ellipse cx="330" cy="250" rx="210" ry="240" fill="url(#rim)" />
          {/* yaka ve omuz dikişi — silueti "kişi" gibi okutur */}
          <path d="M356 452 q54 44 108 4" fill="none" stroke={EDIT.sageSoft} strokeOpacity="0.30" strokeWidth="10" strokeLinecap="round" />
          <path d="M300 560 q110 26 220 0" fill="none" stroke={EDIT.sageSoft} strokeOpacity="0.16" strokeWidth="7" strokeLinecap="round" />
          <path d="M330 148 q82 12 128 74" fill="none" stroke={EDIT.sageSoft} strokeOpacity="0.22" strokeWidth="9" strokeLinecap="round" />
        </svg>
      </div>

      {/* masa ön plan */}
      <div style={{ position: "absolute", left: "-6%", right: "-6%", bottom: 0, height: "17%", background: `linear-gradient(to bottom, #D9CCB6 0%, ${EDIT.beige} 30%, #C6B79D 100%)`, transform: `translateY(${breathe}px)`, boxShadow: `0 ${-20 * u}px ${46 * u}px rgba(90,74,54,.20)` }} />
      <div style={{ position: "absolute", left: "3%", bottom: "7%", width: 340 * u, height: 236 * u, background: `linear-gradient(160deg, ${EDIT.paper}, #F3ECDD)`, transform: "rotate(-7deg)", boxShadow: `0 ${18 * u}px ${34 * u}px rgba(90,74,54,.26)` }}>
        <svg viewBox="0 0 350 244" style={{ width: "100%", height: "100%" }}>
          <text x="175" y="176" textAnchor="middle" fill={EDIT.charcoal} fillOpacity="0.5" fontSize="190" fontFamily='"Noto Serif", Georgia, serif' fontWeight="700">?</text>
          <path d="M70 208 h150" stroke={EDIT.charcoal} strokeOpacity="0.18" strokeWidth="4" strokeLinecap="round" />
          <path d="M70 228 h92" stroke={EDIT.charcoal} strokeOpacity="0.14" strokeWidth="4" strokeLinecap="round" />
        </svg>
      </div>
      <div style={{ position: "absolute", left: "44%", bottom: "9%", width: 220 * u, height: 15 * u, borderRadius: 8 * u, transform: "rotate(-14deg)", background: `linear-gradient(90deg, ${EDIT.charcoal}, #5A625A)`, boxShadow: `0 ${8 * u}px ${16 * u}px rgba(90,74,54,.28)` }} />

      <Bokeh u={u} x={80} y={4} size={300} color="#fffdf3" opacity={0.55} />
      <DofEdges u={u} color="rgba(246,240,229,.92)" />
      <PaperTexture u={u} opacity={0.32} />
    </AbsoluteFill>
  );
};

/* --------------------------- 3 · MASA / NESNELER -------------------------- */

const Book: React.FC<{ u: number; w: number; h: number; tone: string; band: string; offset: number; rotate: number }> = ({ u, w, h, tone, band, offset, rotate }) => (
  <div
    style={{
      position: "absolute",
      left: offset * u,
      bottom: 0,
      width: w * u,
      height: h * u,
      borderRadius: `${6 * u}px ${10 * u}px ${8 * u}px ${6 * u}px`,
      background: tone,
      transform: `rotate(${rotate}deg)`,
      boxShadow: `0 ${16 * u}px ${26 * u}px rgba(70,56,38,.28)`,
      overflow: "hidden",
    }}
  >
    <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: 16 * u, background: "rgba(0,0,0,.12)" }} />
    <div style={{ position: "absolute", left: 34 * u, right: 22 * u, top: "38%", height: 10 * u, background: band, opacity: 0.9 }} />
    <div style={{ position: "absolute", left: 34 * u, right: 22 * u, top: "52%", height: 5 * u, background: band, opacity: 0.55 }} />
    <div style={{ position: "absolute", left: 34 * u, right: 22 * u, bottom: "22%", height: 5 * u, background: band, opacity: 0.4 }} />
  </div>
);

const DeskObjects: React.FC<{ u: number }> = ({ u }) => {
  const f = useCurrentFrame();
  const float = Math.sin(f / 34) * 2 * u;
  return (
    <AbsoluteFill style={{ background: `linear-gradient(150deg, #F8F2E5 0%, ${EDIT.cream} 34%, #E9DFCC 100%)`, overflow: "hidden" }}>
      {/* masa yüzeyi — tepeden, ahşap dokusu */}
      <AbsoluteFill style={{ backgroundImage: `repeating-linear-gradient(92deg, rgba(120,100,70,0) 0 ${120 * u}px, rgba(120,100,70,.08) ${120 * u}px ${122 * u}px)`, opacity: 0.7 }} />
      {/* sol üst ışık */}
      <div style={{ position: "absolute", left: "-30%", top: "-30%", width: "110%", height: "100%", background: "radial-gradient(circle at 26% 26%, rgba(255,253,244,.98), rgba(255,252,240,0) 62%)", filter: `blur(${16 * u}px)` }} />

      <div style={{ position: "absolute", left: 0, right: 0, top: "40%", bottom: 0, transform: `translateY(${float}px)` }}>
        {/* açık kitap */}
        <div style={{ position: "absolute", left: "11%", top: "25%", width: "76%", height: "54%", transform: "rotate(-6deg)" }}>
          <div style={{ position: "absolute", left: 0, right: 0, bottom: -18 * u, height: 40 * u, background: "rgba(90,74,54,.20)", filter: `blur(${14 * u}px)`, borderRadius: "50%" }} />
          {/* sayfalar */}
          <div style={{ position: "absolute", inset: 0, background: `linear-gradient(120deg, ${EDIT.paper} 0%, #F4ECDC 100%)`, borderRadius: 4 * u, boxShadow: `0 ${20 * u}px ${44 * u}px rgba(90,74,54,.26), inset 0 0 ${40 * u}px rgba(160,140,105,.10)` }} />
          {/* cilt */}
          <div style={{ position: "absolute", left: "50%", top: 0, bottom: 0, width: 26 * u, marginLeft: -13 * u, background: "linear-gradient(90deg, rgba(120,100,70,.02), rgba(120,100,70,.24), rgba(255,255,255,.65), rgba(120,100,70,.20), rgba(120,100,70,.02))" }} />
          {/* sayfa çizgileri */}
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <React.Fragment key={i}>
              <div style={{ position: "absolute", left: "6%", right: "54%", top: `${17 + i * 12}%`, height: 1.6 * u, background: "rgba(52,58,54,.19)" }} />
              <div style={{ position: "absolute", left: "56%", right: "7%", top: `${15 + i * 12}%`, height: 1.6 * u, background: "rgba(52,58,54,.16)" }} />
            </React.Fragment>
          ))}
          {/* kenar yaprak kalınlığı */}
          <div style={{ position: "absolute", left: "1.5%", right: "1.5%", bottom: -5 * u, height: 6 * u, background: "#EAE0CD", borderRadius: 2 * u }} />
        </div>

        {/* su bardağı — tepeden */}
        <div style={{ position: "absolute", right: "9%", top: "3%", width: 232 * u, height: 232 * u }}>
          <div style={{ position: "absolute", left: 10 * u, top: 16 * u, width: "100%", height: "100%", borderRadius: "50%", background: "rgba(70,56,38,.16)", filter: `blur(${10 * u}px)` }} />
          <div style={{ position: "absolute", inset: 0, borderRadius: "50%", background: "linear-gradient(140deg, rgba(255,255,255,.85), rgba(255,255,255,.28) 50%, rgba(255,255,255,.5))", border: `${2 * u}px solid rgba(255,255,255,.85)`, boxShadow: `0 ${16 * u}px ${34 * u}px rgba(70,56,38,.18)` }}>
            <div style={{ position: "absolute", inset: 16 * u, borderRadius: "50%", background: "radial-gradient(circle at 40% 34%, rgba(201,211,191,.55), rgba(165,181,154,.75))" }} />
            <div style={{ position: "absolute", left: "16%", top: "10%", width: 44 * u, height: 88 * u, borderRadius: "50%", background: "linear-gradient(to bottom, rgba(255,255,255,.95), rgba(255,255,255,0))", transform: "rotate(18deg)" }} />
            <div style={{ position: "absolute", inset: 24 * u, borderRadius: "50%", border: `${1.5 * u}px solid rgba(255,255,255,.55)` }} />
          </div>
        </div>

        {/* kalemler */}
        <div style={{ position: "absolute", left: "11%", top: "11%", width: 300 * u, height: 19 * u, transform: "rotate(-12deg)" }}>
          <div style={{ position: "absolute", inset: 0, borderRadius: 10 * u, background: `linear-gradient(90deg, ${EDIT.charcoal}, #5A625A)`, boxShadow: `0 ${9 * u}px ${18 * u}px rgba(70,56,38,.24)` }} />
          <div style={{ position: "absolute", right: -4 * u, top: 3 * u, width: 26 * u, height: 14 * u, background: EDIT.beige, clipPath: "polygon(0 0, 100% 50%, 0 100%)" }} />
        </div>
        <div style={{ position: "absolute", left: "27%", top: "17.5%", width: 268 * u, height: 13 * u, transform: "rotate(6deg)", opacity: 0.9 }}>
          <div style={{ position: "absolute", inset: 0, borderRadius: 7 * u, background: `linear-gradient(90deg, ${EDIT.sageDeep}, ${EDIT.sage})`, boxShadow: `0 ${7 * u}px ${14 * u}px rgba(70,56,38,.18)` }} />
        </div>

        {/* adaçayı dalı */}
        <div style={{ position: "absolute", right: "9%", bottom: "12%", width: 98 * u, height: 138 * u, transform: "rotate(8deg)" }}>
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div key={i} style={{ position: "absolute", left: `${(i % 2) * 34}%`, bottom: `${i * 14}%`, width: 38 * u, height: 68 * u, borderRadius: "50% 50% 46% 46%", background: i % 2 ? EDIT.sage : EDIT.sageDeep, transform: `rotate(${i % 2 ? 28 : -20}deg)`, boxShadow: `0 ${7 * u}px ${13 * u}px rgba(70,56,38,.16)` }} />
          ))}
        </div>
      </div>

      <Bokeh u={u} x={70} y={2} size={260} color="#fffdf5" opacity={0.45} />
      <DofEdges u={u} color="rgba(243,236,224,.9)" />
      <PaperTexture u={u} opacity={0.3} />
      <div style={{ position: "absolute", inset: 0, background: "radial-gradient(90% 70% at 45% 45%, rgba(90,74,54,0) 55%, rgba(90,74,54,.14) 100%)" }} />
    </AbsoluteFill>
  );
};

/* ------------------------------ 4 · SAAT -------------------------------- */

const Clock: React.FC<{ u: number }> = ({ u }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame: f - 2, fps, config: { damping: 18, stiffness: 70 } });
  const min = -18 + f * 0.55;
  const hour = -60 + f * 0.05;
  const clockU = 1180;
  return (
    <AbsoluteFill style={{ background: `linear-gradient(160deg, ${EDIT.paper} 0%, ${EDIT.cream} 52%, #E7DCC8 100%)`, overflow: "hidden" }}>
      {/* kadran */}
      <div
        style={{
          position: "absolute",
          left: "6%",
          top: "24%",
          width: clockU * u,
          height: clockU * u,
          borderRadius: "50%",
          transform: `scale(${0.86 + 0.14 * s})`,
          opacity: Math.min(1, s * 1.6),
          background: `radial-gradient(circle at 34% 26%, #FFFCF4 0%, ${EDIT.paper} 42%, #EFE6D4 100%)`,
          boxShadow: `0 ${40 * u}px ${90 * u}px rgba(90,74,54,.22), inset 0 0 ${60 * u}px rgba(160,140,105,.12), inset 0 0 0 ${3 * u}px rgba(52,58,54,.10)`,
        }}
      >
        <svg viewBox="0 0 1000 1000" style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}>
          {Array.from({ length: 60 }).map((_, i) => {
            const a = (i / 60) * Math.PI * 2;
            const major = i % 5 === 0;
            const r1 = major ? 372 : 400;
            return (
              <line
                key={i}
                x1={500 + Math.sin(a) * r1}
                y1={500 - Math.cos(a) * r1}
                x2={500 + Math.sin(a) * 424}
                y2={500 - Math.cos(a) * 424}
                stroke={EDIT.charcoal}
                strokeOpacity={major ? 0.55 : 0.24}
                strokeWidth={major ? 7 : 3.4}
                strokeLinecap="round"
              />
            );
          })}
          {[
            ["XII", 500, 214],
            ["III", 786, 500],
            ["VI", 500, 786],
            ["IX", 214, 500],
          ].map(([t, x, y], i) => (
            <text key={i} x={x as number} y={y as number} textAnchor="middle" dominantBaseline="middle" fill={EDIT.charcoal} fillOpacity="0.68" fontSize="58" fontFamily='"Noto Serif", Georgia, serif' letterSpacing="2">
              {t as string}
            </text>
          ))}
        </svg>

        {/* akrep / yelkovan */}
        <div style={{ position: "absolute", left: "50%", top: "50%", width: 9 * u, height: 250 * u, marginLeft: -4.5 * u, marginTop: -250 * u, transformOrigin: "50% 100%", transform: `rotate(${hour}deg)`, background: `linear-gradient(to top, ${EDIT.charcoal}, #5A625A)`, borderRadius: 6 * u }} />
        <div style={{ position: "absolute", left: "50%", top: "50%", width: 5 * u, height: 336 * u, marginLeft: -2.5 * u, marginTop: -336 * u, transformOrigin: "50% 100%", transform: `rotate(${min}deg)`, background: EDIT.charcoal, borderRadius: 4 * u }} />
        <div style={{ position: "absolute", left: "50%", top: "50%", width: 22 * u, height: 22 * u, marginLeft: -11 * u, marginTop: -11 * u, borderRadius: "50%", background: EDIT.charcoal }} />
      </div>

      {/* zaman yayları */}
      <svg viewBox="0 0 1080 1920" style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}>
        <circle cx="560" cy="740" r="560" fill="none" stroke={EDIT.sageDeep} strokeOpacity="0.35" strokeWidth={2.5 * u} strokeDasharray={`${8 * u} ${16 * u}`} transform={`rotate(${f * 0.18} 560 740)`} />
        <circle cx="560" cy="740" r="640" fill="none" stroke={EDIT.orangeDeep} strokeOpacity="0.12" strokeWidth={1.5 * u} />
      </svg>

      <Bokeh u={u} x={76} y={88} size={340} color="#fffdf4" opacity={0.4} />
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(245,241,232,.55) 0%, rgba(245,241,232,0) 26%)" }} />
      <PaperTexture u={u} opacity={0.42} />
      <div style={{ position: "absolute", inset: 0, background: "radial-gradient(70% 50% at 40% 40%, rgba(255,255,255,0) 40%, rgba(120,100,70,.14) 100%)" }} />
    </AbsoluteFill>
  );
};

/* --------------------------- 5 · DÜŞÜNCE ŞEKİLLERİ ------------------------ */

const ThoughtShapes: React.FC<{ u: number }> = ({ u }) => {
  const f = useCurrentFrame();
  const rot = f * 0.25;
  const nodes = [
    { x: 62, y: 30, r: 26, c: EDIT.charcoal },
    { x: 78, y: 44, r: 16, c: EDIT.sageDeep },
    { x: 54, y: 52, r: 12, c: EDIT.beigeDeep },
    { x: 70, y: 62, r: 20, c: EDIT.sage },
    { x: 44, y: 38, r: 9, c: EDIT.charcoal },
    { x: 36, y: 60, r: 14, c: EDIT.sageSoft },
  ];
  return (
    <AbsoluteFill style={{ background: `linear-gradient(150deg, #F8F4E9 0%, ${EDIT.cream} 42%, #E4E7DA 100%)`, overflow: "hidden" }}>
      <div style={{ position: "absolute", right: "-24%", top: "8%", width: "92%", height: "80%", opacity: 0.9 }}>
        {/* eş merkezli halkalar */}
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            style={{
              position: "absolute",
              left: `${50 - (26 + i * 8)}%`,
              top: `${50 - (26 + i * 8)}%`,
              width: `${(52 + i * 16)}%`,
              height: `${(52 + i * 16)}%`,
              borderRadius: "50%",
              border: `${(i === 1 ? 2.5 : 1.5) * u}px solid rgba(124,142,113,${0.34 - i * 0.06})`,
              transform: `rotate(${rot * (i % 2 ? -1 : 1) * 0.4}deg)`,
            }}
          />
        ))}
        <svg viewBox="0 0 800 800" style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}>
          <g transform={`rotate(${rot * 0.5} 400 400)`}>
            <circle cx="400" cy="400" r="290" fill="none" stroke={EDIT.charcoal} strokeOpacity="0.22" strokeWidth={2 * u} strokeDasharray={`${3 * u} ${13 * u}`} />
            <circle cx="400" cy="400" r="208" fill="none" stroke={EDIT.sageDeep} strokeOpacity="0.3" strokeWidth={1.6 * u} />
          </g>
          <g stroke={EDIT.charcoal} strokeOpacity="0.18" strokeWidth={1.8 * u}>
            <line x1="400" y1="400" x2="620" y2="250" />
            <line x1="400" y1="400" x2="300" y2="600" />
            <line x1="400" y1="400" x2="520" y2="580" />
          </g>
          <circle cx="400" cy="400" r="54" fill={EDIT.sage} fillOpacity="0.35" stroke={EDIT.sageDeep} strokeOpacity="0.5" strokeWidth={2 * u} />
        </svg>
        {nodes.map((n, i) => (
          <div
            key={i}
            style={{
              position: "absolute",
              left: `${n.x}%`,
              top: `${n.y}%`,
              width: n.r * 2 * u,
              height: n.r * 2 * u,
              borderRadius: "50%",
              background: n.c,
              opacity: 0.85,
              transform: `translateY(${Math.sin(f / 30 + i) * 6 * u}px)`,
              boxShadow: `0 ${10 * u}px ${22 * u}px rgba(70,56,38,.18)`,
            }}
          />
        ))}
      </div>
      {/* yüzen kağıt parçaları */}
      {[
        { x: 12, y: 62, s: 120, r: -8, d: 0.4 },
        { x: 24, y: 74, s: 90, r: 6, d: 0.9 },
        { x: 8, y: 44, s: 70, r: 12, d: 1.4 },
      ].map((p, i) => (
        <div
          key={i}
          style={{
            position: "absolute",
            left: `${p.x}%`,
            top: `${p.y}%`,
            width: p.s * u,
            height: p.s * u * 1.28,
            background: `linear-gradient(160deg, ${EDIT.paper}, ${EDIT.beige})`,
            transform: `rotate(${p.r + Math.sin(f / 40 + p.d) * 2}deg) translateY(${Math.sin(f / 34 + p.d) * 8 * u}px)`,
            boxShadow: `0 ${16 * u}px ${30 * u}px rgba(70,56,38,.16)`,
            opacity: 0.9,
          }}
        >
          {[0, 1, 2].map((k) => (
            <div key={k} style={{ position: "absolute", left: "14%", right: "18%", top: `${30 + k * 16}%`, height: 1.6 * u, background: "rgba(52,58,54,.16)" }} />
          ))}
        </div>
      ))}
      <Bokeh u={u} x={80} y={80} size={320} color="#fffdf2" opacity={0.4} />
      <PaperTexture u={u} opacity={0.36} />
      <div style={{ position: "absolute", inset: 0, background: "radial-gradient(80% 60% at 60% 45%, rgba(255,255,255,0) 45%, rgba(120,100,70,.12) 100%)" }} />
    </AbsoluteFill>
  );
};

/* ----------------------------- 6 · SABAH IŞIĞI --------------------------- */

const MorningLight: React.FC<{ u: number }> = ({ u }) => {
  const f = useCurrentFrame();
  const motes = Array.from({ length: 18 }).map((_, i) => {
    const seed = (i * 137.5) % 100;
    const x = (seed * 9.7) % 100;
    const y = ((seed * 3.3 + f * (0.14 + (i % 5) * 0.03)) % 100);
    return { x, y, s: 4 + (i % 6) * 3, o: 0.18 + (i % 4) * 0.12 };
  });
  return (
    <AbsoluteFill style={{ background: `linear-gradient(180deg, #FDFAF0 0%, ${EDIT.cream} 42%, #EEE3CF 100%)`, overflow: "hidden" }}>
      {/* sabah ışığı huzmesi */}
      <div style={{ position: "absolute", left: "-14%", top: "-34%", width: "130%", height: "120%", transform: "rotate(-14deg)", background: "linear-gradient(100deg, rgba(255,252,238,0) 18%, rgba(255,252,238,.95) 48%, rgba(255,250,232,0) 74%)", filter: `blur(${24 * u}px)` }} />
      {/* pencere — yumuşak, gerçek bir ışık kaynağı */}
      <div style={{ position: "absolute", right: "-4%", top: "-8%", width: "46%", height: "46%", transform: "rotate(-2deg)", background: "linear-gradient(160deg, rgba(255,255,250,.98), rgba(255,251,236,.55))", filter: `blur(${6 * u}px)`, boxShadow: `0 0 ${80 * u}px rgba(255,250,232,.9)` }}>
        <div style={{ position: "absolute", left: "50%", top: 0, bottom: 0, width: 5 * u, background: "rgba(232,223,208,.85)" }} />
        <div style={{ position: "absolute", top: "50%", left: 0, right: 0, height: 5 * u, background: "rgba(232,223,208,.85)" }} />
      </div>

      {/* masa yüzeyi */}
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: "26%", background: `linear-gradient(to bottom, ${EDIT.beigeDeep} 0%, #D2C3AA 100%)` }} />
      <div style={{ position: "absolute", left: 0, right: 0, bottom: "26%", height: 3 * u, background: "rgba(90,74,54,.16)" }} />

      {/* yumuşak tepeler */}
      <div style={{ position: "absolute", left: "-14%", right: "-14%", bottom: "16%", height: "26%", borderRadius: "50% 50% 0 0", background: `linear-gradient(180deg, ${EDIT.sageSoft} 0%, ${EDIT.sage} 100%)`, opacity: 0.26, filter: `blur(${3 * u}px)` }} />
      <div style={{ position: "absolute", left: "-26%", right: "34%", bottom: "12%", height: "22%", borderRadius: "50% 50% 0 0", background: `linear-gradient(180deg, rgba(165,181,154,.7), ${EDIT.sageDeep})`, opacity: 0.18, filter: `blur(${3 * u}px)` }} />

      {/* toz zerreleri */}
      {motes.map((m, i) => (
        <div key={i} style={{ position: "absolute", left: `${m.x}%`, top: `${m.y}%`, width: m.s * u, height: m.s * u, borderRadius: "50%", background: "#FFFDF4", opacity: m.o, filter: `blur(${1.4 * u}px)` }} />
      ))}

      {/* açık defter */}
      <div style={{ position: "absolute", left: "12%", bottom: "13%", width: "68%", height: "25%", transform: "rotate(-4deg)" }}>
        <div style={{ position: "absolute", left: 4 * u, right: 4 * u, bottom: -14 * u, height: 34 * u, background: "rgba(90,74,54,.24)", filter: `blur(${12 * u}px)`, borderRadius: "50%" }} />
        <div style={{ position: "absolute", inset: 0, background: `linear-gradient(150deg, ${EDIT.paper}, #F1E9D9)`, borderRadius: 3 * u, boxShadow: `0 ${18 * u}px ${40 * u}px rgba(90,74,54,.24)` }} />
        <div style={{ position: "absolute", left: "50%", top: 0, bottom: 0, width: 2 * u, background: "rgba(120,100,70,.18)" }} />
        {[0, 1, 2, 3].map((i) => (
          <div key={i} style={{ position: "absolute", left: "7%", right: "55%", top: `${22 + i * 15}%`, height: 1.6 * u, background: "rgba(52,58,54,.15)" }} />
        ))}
        <div style={{ position: "absolute", left: "58%", right: "8%", top: "34%", height: 1.6 * u, background: "rgba(52,58,54,.12)" }} />
        <div style={{ position: "absolute", left: "58%", right: "16%", top: "48%", height: 1.6 * u, background: "rgba(52,58,54,.16)" }} />
        {/* defter üstünde kalem */}
        <div style={{ position: "absolute", left: "16%", top: "20%", width: 230 * u, height: 12 * u, borderRadius: 7 * u, transform: "rotate(-5deg)", background: `linear-gradient(90deg, ${EDIT.charcoal}, #59615A)`, boxShadow: `0 ${6 * u}px ${12 * u}px rgba(90,74,54,.22)` }} />
        {/* güneş lekesi */}
        <div style={{ position: "absolute", left: "34%", top: "-30%", width: "58%", height: "120%", background: "linear-gradient(100deg, rgba(255,253,242,0), rgba(255,253,242,.85), rgba(255,253,242,0))", transform: "rotate(-16deg)", filter: `blur(${10 * u}px)` }} />
      </div>

      <Bokeh u={u} x={14} y={6} size={420} color="#fffdf6" opacity={0.7} />
      <Bokeh u={u} x={62} y={2} size={300} color="#fffbee" opacity={0.5} />
      <PaperTexture u={u} opacity={0.36} />
      <div style={{ position: "absolute", inset: 0, background: `linear-gradient(180deg, rgba(255,253,246,.35) 0%, rgba(255,253,246,0) 30%)` }} />
    </AbsoluteFill>
  );
};

/** Sahne indeksine göre kompozisyon seçer; 7'den sonrası kapanış görseline döner. */
export const SceneVisual: React.FC<{ index: number; u: number; width: number; height: number }> = ({ index, u, width, height }) => {
  switch (index % 7) {
    case 0:
      return <Notebook u={u} width={width} height={height} />;
    case 1:
      return <Tablet u={u} />;
    case 2:
      return <HardQuestion u={u} />;
    case 3:
      return <DeskObjects u={u} />;
    case 4:
      return <Clock u={u} />;
    case 5:
      return <ThoughtShapes u={u} />;
    default:
      return <MorningLight u={u} />;
  }
};
