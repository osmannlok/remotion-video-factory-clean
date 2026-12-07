import React from "react";
import { AbsoluteFill, Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import type { Cue } from "../../core/schema";
import { computeSubtitleLayout, wrapText } from "../../core/subtitleLayout";
import { FONT_SANS, FONT_SERIF, type SceneProps, unit } from "../components/common";
import { SceneVisual } from "../components/editorial/StudyScenes";
import { EDIT, EDIT_BG } from "../components/editorial/theme";

/**
 * EDİTORYAL — ICF temelli öğrenci koçluğu.
 * Sıcak kağıt zeminler, sahneye özel sinematik kompozisyonlar, kelime kelime
 * kinetik tipografi ve farklı mask/zoom geçişleri. Altyazı koyu kapsülde,
 * vurgu kelimesi turuncu. Turuncu yalnızca vurgu içindir.
 */

const EASE = Easing.bezier(0.22, 0.9, 0.16, 1);

/** *kelime* işaretini ayırır: {text, emph}[] */
const parseWords = (raw: string) =>
  raw
    .replace(/\s+/g, " ")
    .trim()
    .split(" ")
    .map((w) => {
      const m = /^\*(.+)\*$/.exec(w);
      return m ? { text: m[1].replace(/\*/g, ""), emph: true } : { text: w.replace(/\*/g, ""), emph: false };
    })
    .filter((w) => w.text.length > 0);

/* ------------------------------ kinetik başlık ----------------------------- */

const KineticLine: React.FC<{ raw: string; u: number; fontSize: number; delay?: number; align: "left" | "center" | "right" }> = ({ raw, u, fontSize, delay = 0, align }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const words = parseWords(raw);
  return (
    <div style={{ display: "flex", flexWrap: "wrap", justifyContent: align === "center" ? "center" : align === "right" ? "flex-end" : "flex-start", columnGap: fontSize * 0.26, rowGap: fontSize * 0.06 }}>
      {words.map((w, i) => {
        const p = spring({ frame: frame - delay - i * 3, fps, config: { damping: 16, stiffness: 120, mass: 0.8 } });
        return (
          <span key={i} style={{ display: "inline-block", overflow: "hidden", paddingBottom: fontSize * 0.12, marginBottom: -fontSize * 0.12 }}>
            <span
              style={{
                display: "inline-block",
                transform: `translateY(${(1 - p) * 105}%) rotate(${(1 - p) * -3}deg) scale(${w.emph ? 0.9 + 0.1 * p : 1})`,
                opacity: Math.min(1, p * 1.6),
                fontFamily: FONT_SERIF,
                fontWeight: 700,
                fontSize,
                lineHeight: 0.98,
                letterSpacing: `${-fontSize * 0.014}px`,
                color: w.emph ? EDIT.orange : EDIT.charcoal,
                position: "relative",
                whiteSpace: "nowrap",
              }}
            >
              {w.text}
              {w.emph ? (
                <span
                  style={{
                    position: "absolute",
                    left: 0,
                    bottom: fontSize * 0.04,
                    height: Math.max(2, fontSize * 0.035),
                    width: `${interpolate(p, [0.55, 1], [0, 100], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })}%`,
                    background: EDIT.orange,
                    opacity: 0.55,
                  }}
                />
              ) : null}
            </span>
          </span>
        );
      })}
    </div>
  );
};

/* -------------------------------- üst şerit -------------------------------- */

const TopBar: React.FC<{ label: string; index: number; total: number; u: number }> = ({ label, index, total, u }) => {
  const f = useCurrentFrame();
  const o = interpolate(f, [0, 16], [0, 1], { extrapolateRight: "clamp" });
  return (
    <div style={{ position: "absolute", top: 74 * u, left: 62 * u, right: 62 * u, display: "flex", alignItems: "center", justifyContent: "space-between", opacity: o }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12 * u }}>
        <div style={{ width: 26 * u, height: 2 * u, background: EDIT.sageDeep }} />
        <span style={{ fontFamily: FONT_SANS, fontWeight: 700, fontSize: 15 * u, letterSpacing: 3.4 * u, color: "rgba(52,58,54,.62)", textTransform: "uppercase" }}>{label}</span>
      </div>
      <span style={{ fontFamily: FONT_SANS, fontWeight: 700, fontSize: 15 * u, letterSpacing: 2 * u, color: "rgba(52,58,54,.42)" }}>
        {String(index + 1).padStart(2, "0")} / {String(total).padStart(2, "0")}
      </span>
    </div>
  );
};

/* --------------------------------- altyazı -------------------------------- */

const Caption: React.FC<{ cues: Cue[]; settings: SceneProps["settings"] }> = ({ cues, settings }) => {
  const f = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  if (!settings.subtitles.enabled) return null;
  const t = f / fps;
  const cue = cues.find((c) => t >= c.start && t < c.end);
  if (!cue) return null;
  const L = computeSubtitleLayout(width, height, settings.subtitles.fontScale, settings.subtitles.position);
  const lines = wrapText(cue.text, L.maxCharsPerLine);
  const flat = lines.flatMap((l) => l.split(" "));
  const totalChars = flat.reduce((a, w) => a + w.length + 1, 0);
  const progress = (t - cue.start) / Math.max(0.01, cue.end - cue.start);
  const fade = Math.min(interpolate(t, [cue.start, cue.start + 0.14], [0, 1], { extrapolateRight: "clamp" }), interpolate(t, [cue.end - 0.1, cue.end], [1, 0], { extrapolateLeft: "clamp" }));

  let acc = 0;
  let wi = 0;
  const pos: React.CSSProperties =
    settings.subtitles.position === "center" ? { top: "50%", transform: "translateY(-50%)" }
    : settings.subtitles.position === "top" ? { top: L.topPx ?? 0 }
    : { bottom: L.bottomPx ?? 0 };

  return (
    <div style={{ position: "absolute", left: 0, right: 0, display: "flex", justifyContent: "center", padding: `0 ${40}px`, opacity: fade, ...pos, zIndex: 20 }}>
      <div
        style={{
          maxWidth: L.maxWidthPx * 1.16,
          background: "rgba(48,54,49,.82)",
          borderRadius: 10,
          padding: `${L.fontSize * 0.32}px ${L.fontSize * 0.5}px`,
          boxShadow: "0 10px 26px rgba(40,44,40,.18)",
          textAlign: "center",
        }}
      >
        {lines.map((line, li) => (
          <div key={li} style={{ fontFamily: FONT_SANS, fontWeight: 600, fontSize: L.fontSize, lineHeight: L.lineHeight, color: "#F7F2E7", letterSpacing: 0.2 }}>
            {line.split(" ").map((w) => {
              const start = acc / totalChars;
              acc += w.length + 1;
              const active = settings.subtitles.highlight && progress >= start && progress < acc / totalChars;
              wi++;
              return (
                <span key={wi} style={{ color: active ? EDIT.orange : "#F7F2E7", transition: "none" }}>
                  {w}{" "}
                </span>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
};

/* -------------------------------- geçişler -------------------------------- */

const REVEAL_TYPES = ["zoom-soft", "slide-right", "mask-up", "mask-right", "blur-scale"] as const;

const Reveal: React.FC<{ kind: (typeof REVEAL_TYPES)[number]; children: React.ReactNode }> = ({ kind, children }) => {
  const f = useCurrentFrame();
  const p = interpolate(f, [0, 14], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: EASE });
  let style: React.CSSProperties = { position: "absolute", inset: 0 };

  if (kind === "zoom-soft") style = { ...style, opacity: Math.min(1, p * 1.35), transform: `scale(${1.09 - 0.09 * p})` };
  else if (kind === "slide-right") style = { ...style, opacity: Math.min(1, p * 1.4), transform: `translateX(${(1 - p) * 12}%) rotate(${(1 - p) * 1.2}deg)` };
  else if (kind === "mask-up") style = { ...style, clipPath: `inset(${(1 - p) * 100}% 0 0 0)` };
  else if (kind === "mask-right") style = { ...style, clipPath: `inset(0 ${(1 - p) * 100}% 0 0)` };
  else style = { ...style, opacity: Math.min(1, p * 1.25), filter: `blur(${(1 - p) * 14}px)`, transform: `scale(${1.04 - 0.04 * p})` };

  return <div style={style}>{children}</div>;
};

/* --------------------------------- şablon --------------------------------- */

export const Editorial: React.FC<SceneProps> = ({ scene, settings, frames, width, height, index, total }) => {
  const u = unit(width, height);
  const f = useCurrentFrame();
  const raw = (scene.onScreenText || "").trim();
  const len = raw.replace(/\*/g, "").length;
  const fontSize = (len > 30 ? 62 : len > 22 ? 74 : len > 14 ? 86 : 96) * u;
  const kind = REVEAL_TYPES[(index % REVEAL_TYPES.length + REVEAL_TYPES.length) % REVEAL_TYPES.length];
  const isFinal = index === total - 1;
  const key = isFinal ? 6 : index % 7;
  const bgKey = (["paperWarm", "window", "paperWarm", "dusk", "paperWarm", "sageWash", "window"] as const)[key];

  // kamera hareketi — yalnızca görsel katmanı kayar, yazı sabit kalır
  const p = interpolate(f, [0, Math.max(1, frames - 1)], [0, 1], { extrapolateRight: "clamp" });
  const dir = index % 2 === 0 ? 1 : -1;
  const camScale = 1.035 + 0.055 * p;
  const camX = dir * 16 * u * p;
  const camY = -14 * u * p;

  const blockDelay = 6;

  const block = (() => {
    switch (key) {
      case 0:
        return (
          <div style={{ position: "absolute", left: 66 * u, right: 66 * u, top: 0, bottom: 0, display: "flex", alignItems: "center", justifyContent: "center", textAlign: "center" }}>
            <div style={{ marginTop: -40 * u }}>
              <KineticLine raw={raw || "TEMBEL DEĞİLSİN."} u={u} fontSize={fontSize * 1.02} delay={blockDelay} align="center" />
              <div style={{ height: 1.5 * u, width: 86 * u, background: "rgba(52,58,54,.30)", margin: `${26 * u}px auto 0` }} />
            </div>
          </div>
        );
      case 1:
        return (
          <div style={{ position: "absolute", left: 66 * u, right: 110 * u, bottom: 470 * u }}>
            <KineticLine raw={raw} u={u} fontSize={fontSize} delay={blockDelay} align="left" />
            <div style={{ marginTop: 22 * u, width: 64 * u, height: 3 * u, background: EDIT.sageDeep, opacity: 0.55 }} />
          </div>
        );
      case 2:
        return (
          <div style={{ position: "absolute", left: 66 * u, right: 90 * u, top: 208 * u }}>
            <KineticLine raw={raw} u={u} fontSize={fontSize} delay={blockDelay} align="left" />
          </div>
        );
      case 3:
        return (
          <div style={{ position: "absolute", left: 250 * u, right: 66 * u, top: 280 * u, textAlign: "right" }}>
            <KineticLine raw={raw} u={u} fontSize={fontSize} delay={blockDelay} align="right" />
          </div>
        );
      case 4:
        return (
          <div style={{ position: "absolute", left: 70 * u, right: 70 * u, top: 180 * u, textAlign: "center" }}>
            <KineticLine raw={raw} u={u} fontSize={fontSize * 0.9} delay={blockDelay} align="center" />
          </div>
        );
      case 5:
        return (
          <div style={{ position: "absolute", left: 68 * u, right: 150 * u, top: 470 * u }}>
            <KineticLine raw={raw} u={u} fontSize={fontSize} delay={blockDelay} align="left" />
          </div>
        );
      default:
        return (
          <div style={{ position: "absolute", left: 70 * u, right: 70 * u, top: 0, bottom: 0, display: "flex", alignItems: "center", justifyContent: "center", textAlign: "center" }}>
            <div style={{ marginTop: -120 * u }}>
              <KineticLine raw={raw} u={u} fontSize={fontSize} delay={blockDelay} align="center" />
              <div style={{ marginTop: 30 * u, opacity: interpolate(f, [blockDelay + 26, blockDelay + 40], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) }}>
                <div style={{ width: 54 * u, height: 2 * u, background: EDIT.orange, margin: `0 auto ${16 * u}px` }} />
                <div style={{ fontFamily: FONT_SANS, fontWeight: 700, fontSize: 20 * u, letterSpacing: 6 * u, color: "rgba(52,58,54,.62)" }}>ÖĞRENCİ KOÇLUĞU</div>
                <div style={{ marginTop: 8 * u, fontFamily: FONT_SANS, fontWeight: 500, fontSize: 16 * u, letterSpacing: 3 * u, color: "rgba(52,58,54,.40)" }}>ICF TEMELLİ · BİR KONUŞMA</div>
              </div>
            </div>
          </div>
        );
    }
  })();

  return (
    <AbsoluteFill style={{ background: EDIT_BG[bgKey] }}>
      {/* geçiş sırasında arkada kalan kağıt zemin (siyah flaş yok) */}
      <AbsoluteFill style={{ background: EDIT.cream }} />

      <Reveal kind={kind}>
        <AbsoluteFill style={{ background: EDIT_BG[bgKey], overflow: "hidden" }}>
          <div style={{ position: "absolute", inset: -40 * u, transform: `translate(${camX}px, ${camY}px) scale(${camScale})` }}>
            <SceneVisual index={key} u={u} width={width} height={height} />
          </div>

          {/* okunabilirlik için yumuşak ışık perdesi */}
          <AbsoluteFill style={{ background: key === 1 ? "linear-gradient(to top, rgba(245,241,232,.92) 0%, rgba(245,241,232,.35) 34%, rgba(245,241,232,0) 60%)" : "linear-gradient(to bottom, rgba(252,248,240,.55) 0%, rgba(252,248,240,0) 26%)" }} />

          <TopBar label={scene.title || "ÖĞRENCİ KOÇLUĞU"} index={index} total={total} u={u} />
          {block}
          <Caption cues={scene.subtitles} settings={settings} />

          {/* kenar karartma — hafif, sıcak */}
          <AbsoluteFill style={{ background: "radial-gradient(120% 90% at 50% 45%, rgba(90,74,54,0) 58%, rgba(90,74,54,.16) 100%)" }} />
        </AbsoluteFill>
      </Reveal>
    </AbsoluteFill>
  );
};
