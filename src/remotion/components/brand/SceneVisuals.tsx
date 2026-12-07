import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { FONT_SANS, unit } from "../common";
import { BRAND, BRAND_GRADIENT } from "./theme";

const clamp = { extrapolateLeft: "clamp" as const, extrapolateRight: "clamp" as const };

const cardShadow = (u: number) => `0 ${20 * u}px ${48 * u}px rgba(0,0,0,.5)`;

/* ----------------------------- ikonlar ----------------------------- */
const IconPhone: React.FC<{ color: string; size: number }> = ({ color, size }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <path d="M6.5 3.5h3l1.5 4-2 1.5a12 12 0 0 0 6 6l1.5-2 4 1.5v3a2 2 0 0 1-2.2 2A17 17 0 0 1 4.5 5.7 2 2 0 0 1 6.5 3.5Z" stroke={color} strokeWidth="1.8" strokeLinejoin="round" />
  </svg>
);
const IconChat: React.FC<{ color: string; size: number }> = ({ color, size }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v8A2.5 2.5 0 0 1 17.5 16H10l-4.4 3.4A.8.8 0 0 1 4.3 18.8V5.5Z" stroke={color} strokeWidth="1.8" strokeLinejoin="round" />
    <circle cx="9" cy="9.5" r="1" fill={color} /><circle cx="12.5" cy="9.5" r="1" fill={color} /><circle cx="16" cy="9.5" r="1" fill={color} />
  </svg>
);
const IconMail: React.FC<{ color: string; size: number }> = ({ color, size }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <rect x="3.2" y="5" width="17.6" height="14" rx="2.4" stroke={color} strokeWidth="1.8" />
    <path d="m4 7 8 5.5L20 7" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/* --------------------------- 0: HOOK --------------------------- */
const HookVisual: React.FC<{ u: number }> = ({ u }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const sL = spring({ frame: f - 2, fps, config: { damping: 16, stiffness: 120 } });
  const sR = spring({ frame: f - 9, fps, config: { damping: 16, stiffness: 120 } });
  return (
    <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", gap: 28 * u }}>
      {/* İyi vitrin */}
      <div style={{ flex: 1, height: "88%", opacity: sL, transform: `translateX(${(1 - sL) * -70 * u}px) scale(${0.9 + 0.1 * sL})` }}>
        <div style={{ width: "100%", height: "100%", borderRadius: 22 * u, background: "#fff", overflow: "hidden", boxShadow: cardShadow(u), border: `${2 * u}px solid rgba(255,255,255,.6)` }}>
          <div style={{ height: 38 * u, background: BRAND_GRADIENT, display: "flex", alignItems: "center", gap: 7 * u, padding: `0 ${14 * u}px` }}>
            {[0, 1, 2].map((i) => <span key={i} style={{ width: 8 * u, height: 8 * u, borderRadius: "50%", background: "rgba(255,255,255,.8)" }} />)}
            <div style={{ marginLeft: "auto", width: "54%", height: 13 * u, borderRadius: 7 * u, background: "rgba(255,255,255,.4)" }} />
          </div>
          <div style={{ padding: 18 * u }}>
            <div style={{ height: 104 * u, borderRadius: 16 * u, background: `linear-gradient(135deg, ${BRAND.purple}, ${BRAND.magenta})`, display: "flex", alignItems: "center", justifyContent: "center" }}>
              <span style={{ fontFamily: FONT_SANS, fontWeight: 900, fontSize: 26 * u, color: "#fff", letterSpacing: 1 * u }}>PROFESYONEL</span>
            </div>
            <div style={{ marginTop: 14 * u, height: 13 * u, width: "82%", borderRadius: 7 * u, background: "#cfc9dc" }} />
            <div style={{ marginTop: 9 * u, height: 13 * u, width: "62%", borderRadius: 7 * u, background: "#e4dff0" }} />
            <div style={{ marginTop: 18 * u, width: 168 * u, height: 38 * u, borderRadius: 999, background: BRAND_GRADIENT, display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontFamily: FONT_SANS, fontWeight: 800, fontSize: 16 * u }}>BİZE ULAŞ</div>
          </div>
        </div>
      </div>
      {/* Dağınık vitrin */}
      <div style={{ flex: 1, height: "88%", opacity: sR, transform: `translateX(${(1 - sR) * 70 * u}px) rotate(-2.5deg)` }}>
        <div style={{ width: "100%", height: "100%", borderRadius: 22 * u, background: "#241826", overflow: "hidden", boxShadow: cardShadow(u), border: `${2.5 * u}px dashed rgba(255,255,255,.28)`, padding: 16 * u, boxSizing: "border-box" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 * u }}>
            <div style={{ width: 26 * u, height: 26 * u, borderRadius: 7 * u, background: "rgba(255,255,255,.12)" }} />
            <span style={{ color: "#ff6b6b", fontFamily: FONT_SANS, fontWeight: 900, fontSize: 22 * u }}>!</span>
            <div style={{ marginLeft: "auto", height: 10 * u, width: "38%", borderRadius: 5 * u, background: "rgba(255,255,255,.14)" }} />
          </div>
          <div style={{ marginTop: 14 * u, display: "grid", gridTemplateColumns: "1.1fr .9fr", gap: 10 * u }}>
            <div style={{ height: 70 * u, borderRadius: 10 * u, background: "rgba(255,255,255,.08)", display: "flex", alignItems: "center", justifyContent: "center", color: "rgba(255,255,255,.32)", fontFamily: FONT_SANS, fontWeight: 900, fontSize: 30 * u }}>✕</div>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 * u }}>
              <div style={{ height: 10 * u, width: "90%", background: "rgba(255,255,255,.16)", borderRadius: 4 * u, transform: "translateX(6px)" }} />
              <div style={{ height: 10 * u, width: "55%", background: "rgba(255,255,255,.1)", borderRadius: 4 * u }} />
              <div style={{ height: 10 * u, width: "78%", background: "rgba(255,255,255,.14)", borderRadius: 4 * u, transform: "translateX(14px)" }} />
            </div>
          </div>
          <div style={{ marginTop: 12 * u, height: 54 * u, borderRadius: 9 * u, background: "rgba(255,255,255,.05)", border: `1.5px solid rgba(255,255,255,.08)` }} />
          <div style={{ marginTop: 12 * u, display: "flex", gap: 8 * u }}>
            <div style={{ height: 11 * u, width: "42%", background: "rgba(255,255,255,.12)", borderRadius: 4 * u, transform: "rotate(-1deg)" }} />
            <div style={{ height: 11 * u, width: "26%", background: "rgba(255,255,255,.09)", borderRadius: 4 * u, transform: "rotate(1.5deg)" }} />
          </div>
          <div style={{ marginTop: 16 * u, display: "inline-flex", alignItems: "center", gap: 8 * u, padding: `${7 * u}px ${14 * u}px`, borderRadius: 999, background: "rgba(255,107,107,.16)", border: `${1.5 * u}px solid rgba(255,107,107,.5)` }}>
            <span style={{ color: "#ff8a8a", fontFamily: FONT_SANS, fontWeight: 800, fontSize: 14 * u }}>GÜVEN KAYBI</span>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ------------------------- 1: MERAK ------------------------- */
const CuriosityVisual: React.FC<{ u: number }> = ({ u }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const zoom = interpolate(f, [0, 150], [1.0, 1.12], clamp);
  const pulse = 1 + 0.07 * Math.sin(f / 4);
  const s1 = spring({ frame: f - 6, fps, config: { damping: 18 } });
  const s2 = spring({ frame: f - 16, fps, config: { damping: 18 } });
  const phoneW = 380 * u;
  return (
    <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", transform: `scale(${zoom})` }}>
      <div style={{ position: "relative", width: phoneW, height: "100%", maxHeight: 760 * u, borderRadius: 44 * u, background: "#0c0a12", border: `${8 * u}px solid #2b1d38`, boxShadow: cardShadow(u), padding: 12 * u, boxSizing: "border-box" }}>
        <div style={{ width: "100%", height: "100%", borderRadius: 32 * u, background: "#fff", overflow: "hidden", padding: 16 * u, boxSizing: "border-box" }}>
          <div style={{ width: 96 * u, height: 9 * u, borderRadius: 5 * u, background: "#e6e1ef", margin: "0 auto" }} />
          <div style={{ marginTop: 14 * u, height: 42 * u, borderRadius: 999, background: "#f1edf7", display: "flex", alignItems: "center", padding: `0 ${16 * u}px`, gap: 10 * u }}>
            <span style={{ color: BRAND.purple, fontFamily: FONT_SANS, fontWeight: 900, fontSize: 18 * u }}>⌕</span>
            <div style={{ height: 10 * u, width: "60%", borderRadius: 5 * u, background: "#cfc7de" }} />
          </div>
          <div style={{ marginTop: 18 * u, opacity: s1, transform: `translateY(${(1 - s1) * 24 * u}px)` }}>
            <div style={{ display: "flex", gap: 10 * u, alignItems: "center", padding: 10 * u, borderRadius: 14 * u, background: "#f7f4fb", border: `${2 * u}px solid ${BRAND.purple}` }}>
              <div style={{ width: 44 * u, height: 44 * u, borderRadius: 10 * u, background: BRAND_GRADIENT, display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontFamily: FONT_SANS, fontWeight: 900, fontSize: 18 * u }}>A</div>
              <div style={{ flex: 1 }}>
                <div style={{ height: 10 * u, width: "80%", borderRadius: 5 * u, background: "#c9bfdc" }} />
                <div style={{ marginTop: 7 * u, height: 9 * u, width: "55%", borderRadius: 5 * u, background: "#ded6ea" }} />
              </div>
              <span style={{ color: BRAND.magenta, fontFamily: FONT_SANS, fontWeight: 900, fontSize: 15 * u }}>★</span>
            </div>
          </div>
          <div style={{ marginTop: 12 * u, opacity: s2, transform: `translateY(${(1 - s2) * 24 * u}px)` }}>
            <div style={{ display: "flex", gap: 10 * u, alignItems: "center", padding: 10 * u, borderRadius: 14 * u, background: "#f7f4fb" }}>
              <div style={{ width: 44 * u, height: 44 * u, borderRadius: 10 * u, background: "#d9d2e3", display: "flex", alignItems: "center", justifyContent: "center", color: "#8a809c", fontFamily: FONT_SANS, fontWeight: 900, fontSize: 18 * u }}>B</div>
              <div style={{ flex: 1 }}>
                <div style={{ height: 10 * u, width: "70%", borderRadius: 5 * u, background: "#d2cadd" }} />
                <div style={{ marginTop: 7 * u, height: 9 * u, width: "45%", borderRadius: 5 * u, background: "#e2dbec" }} />
              </div>
              <span style={{ color: "#a59bb8", fontFamily: FONT_SANS, fontWeight: 900, fontSize: 15 * u }}>☆</span>
            </div>
          </div>
          <div style={{ marginTop: 16 * u, height: 10 * u, borderRadius: 5 * u, background: "#ece7f4" }} />
        </div>
        {/* büyüteç */}
        <div style={{ position: "absolute", right: -30 * u, top: 150 * u, width: 120 * u, height: 120 * u, borderRadius: "50%", border: `${7 * u}px solid ${BRAND.magenta}`, boxShadow: `0 0 ${26 * u}px ${BRAND.magenta}88`, transform: `scale(${pulse})`, background: "rgba(255,255,255,.06)" }} />
      </div>
    </div>
  );
};

/* --------------------- 2: İLK İZLENİM (eski→yeni) --------------------- */
const SplitVisual: React.FC<{ u: number; frames: number }> = ({ u, frames }) => {
  const f = useCurrentFrame();
  const reveal = interpolate(f, [10, Math.max(12, frames * 0.55)], [0, 1], clamp);
  const oldSite = (
    <div style={{ width: "100%", height: "100%", background: "#2a2530", borderRadius: 18 * u, overflow: "hidden", border: `${2 * u}px solid rgba(255,255,255,.1)`, filter: "grayscale(1)" }}>
      <div style={{ height: 30 * u, background: "#3a3442", display: "flex", alignItems: "center", gap: 6 * u, padding: `0 ${12 * u}px` }}>
        {[0, 1, 2].map((i) => <span key={i} style={{ width: 7 * u, height: 7 * u, borderRadius: "50%", background: "#6b6476" }} />)}
      </div>
      <div style={{ padding: 16 * u }}>
        <div style={{ height: 54 * u, background: "#4a4452", borderRadius: 6 * u, display: "flex", alignItems: "center", justifyContent: "center", color: "#8f8898", fontFamily: FONT_SANS, fontWeight: 900, fontSize: 24 * u }}>ESKİ</div>
        <div style={{ marginTop: 12 * u, height: 10 * u, width: "85%", background: "#514a5a", borderRadius: 4 * u }} />
        <div style={{ marginTop: 8 * u, height: 10 * u, width: "60%", background: "#453f4e", borderRadius: 4 * u }} />
        <div style={{ marginTop: 16 * u, height: 44 * u, background: "#3d3846", borderRadius: 6 * u }} />
      </div>
    </div>
  );
  const newSite = (
    <div style={{ width: "100%", height: "100%", background: "#fff", borderRadius: 18 * u, overflow: "hidden", boxShadow: cardShadow(u) }}>
      <div style={{ height: 34 * u, background: BRAND_GRADIENT, display: "flex", alignItems: "center", gap: 7 * u, padding: `0 ${12 * u}px` }}>
        {[0, 1, 2].map((i) => <span key={i} style={{ width: 7 * u, height: 7 * u, borderRadius: "50%", background: "rgba(255,255,255,.85)" }} />)}
        <span style={{ marginLeft: "auto", color: "#fff", fontFamily: FONT_SANS, fontWeight: 800, fontSize: 13 * u }}>YENİ</span>
      </div>
      <div style={{ padding: 16 * u }}>
        <div style={{ height: 62 * u, borderRadius: 12 * u, background: BRAND_GRADIENT, display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontFamily: FONT_SANS, fontWeight: 900, fontSize: 22 * u }}>MODERN</div>
        <div style={{ marginTop: 12 * u, height: 11 * u, width: "82%", borderRadius: 5 * u, background: "#d2cbe0" }} />
        <div style={{ marginTop: 8 * u, height: 11 * u, width: "58%", borderRadius: 5 * u, background: "#e6e0f0" }} />
        <div style={{ marginTop: 16 * u, width: 130 * u, height: 32 * u, borderRadius: 999, background: BRAND_GRADIENT }} />
      </div>
    </div>
  );
  return (
    <div style={{ width: "100%", height: "100%", position: "relative", display: "flex", alignItems: "center", justifyContent: "center" }}>
      <div style={{ position: "absolute", left: 0, width: "50%", height: "92%" }}>{oldSite}</div>
      <div style={{ position: "absolute", right: 0, width: "50%", height: "92%", clipPath: `inset(0 ${(1 - reveal) * 100}% 0 0)` }}>{newSite}</div>
      <div style={{ position: "absolute", left: "50%", top: 0, bottom: 0, width: 3 * u, transform: "translateX(-50%)", background: `linear-gradient(${BRAND.magenta}, ${BRAND.purple})`, boxShadow: `0 0 ${18 * u}px ${BRAND.magenta}` }} />
      <div style={{ position: "absolute", left: "50%", top: "50%", transform: "translate(-50%, -50%)", width: 54 * u, height: 54 * u, borderRadius: "50%", background: BRAND.purple, display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontFamily: FONT_SANS, fontWeight: 900, fontSize: 24 * u, boxShadow: `0 0 ${22 * u}px ${BRAND.magenta}aa` }}>→</div>
    </div>
  );
};

/* --------------------- 3: MOBİL DENEYİM --------------------- */
const MobileVisual: React.FC<{ u: number }> = ({ u }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const steps = [0, 1, 2].map((i) => spring({ frame: f - (10 + i * 8), fps, config: { damping: 16 } }));
  const load = interpolate(f, [4, 34], [0, 1], clamp);
  return (
    <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", gap: 30 * u }}>
      <div style={{ position: "relative", width: 360 * u, height: "100%", maxHeight: 720 * u, borderRadius: 40 * u, background: "#0c0a12", border: `${8 * u}px solid #2b1d38`, boxShadow: cardShadow(u), padding: 12 * u, boxSizing: "border-box" }}>
        <div style={{ width: "100%", height: "100%", borderRadius: 30 * u, background: "#fff", overflow: "hidden", display: "flex", flexDirection: "column" }}>
          <div style={{ height: 46 * u, background: BRAND_GRADIENT, display: "flex", alignItems: "center", padding: `0 ${16 * u}px` }}>
            <div style={{ width: 90 * u, height: 10 * u, borderRadius: 5 * u, background: "rgba(255,255,255,.85)" }} />
            <div style={{ marginLeft: "auto", display: "flex", flexDirection: "column", gap: 3 * u }}>
              {[0, 1, 2].map((i) => <span key={i} style={{ width: 18 * u, height: 3 * u, borderRadius: 2 * u, background: "#fff" }} />)}
            </div>
          </div>
          <div style={{ height: 4 * u, background: "#eee" }}>
            <div style={{ width: `${load * 100}%`, height: "100%", background: `linear-gradient(90deg, ${BRAND.purple}, ${BRAND.magenta})` }} />
          </div>
          <div style={{ padding: 14 * u, display: "flex", flexDirection: "column", gap: 12 * u }}>
            <div style={{ height: 84 * u, borderRadius: 12 * u, background: BRAND_GRADIENT, display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontFamily: FONT_SANS, fontWeight: 900, fontSize: 20 * u }}>MOBİL</div>
            {steps.map((s, i) => (
              <div key={i} style={{ opacity: s, transform: `translateY(${(1 - s) * 30 * u}px) rotate(${i === 1 ? -0.6 : 0}deg)` }}>
                <div style={{ display: "flex", gap: 10 * u, alignItems: "center", padding: 10 * u, borderRadius: 12 * u, background: "#f6f2fb" }}>
                  <div style={{ width: 40 * u, height: 40 * u, borderRadius: 9 * u, background: i === 1 ? "#e9d4ff" : "#efe8f8" }} />
                  <div style={{ flex: 1 }}>
                    <div style={{ height: 9 * u, width: "75%", borderRadius: 5 * u, background: "#c9bfdc" }} />
                    <div style={{ marginTop: 6 * u, height: 8 * u, width: "50%", borderRadius: 4 * u, background: "#ded6ea" }} />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 14 * u }}>
        <Badge u={u} label="⚡ HIZLI" />
        <Badge u={u} label="📱 UYUMLU" delay />
        <Badge u={u} label="✓ OKUNAKLI" delay2 />
      </div>
    </div>
  );
};

const Badge: React.FC<{ u: number; label: string; delay?: boolean; delay2?: boolean }> = ({ u, label, delay, delay2 }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const d = delay2 ? 24 : delay ? 16 : 8;
  const s = spring({ frame: f - d, fps, config: { damping: 14 } });
  return (
    <div style={{ opacity: s, transform: `translateX(${(1 - s) * 40 * u}px)`, padding: `${10 * u}px ${20 * u}px`, borderRadius: 999, background: "rgba(255,255,255,.12)", border: `${1.5 * u}px solid rgba(255,255,255,.35)`, color: "#fff", fontFamily: FONT_SANS, fontWeight: 800, fontSize: 18 * u, whiteSpace: "nowrap" }}>{label}</div>
  );
};

/* --------------------- 4: GÜVEN VE İLETİŞİM --------------------- */
const ContactVisual: React.FC<{ u: number; frames: number }> = ({ u, frames }) => {
  const f = useCurrentFrame();
  const rows = [
    { icon: "phone" as const, label: "Telefon", sub: "Hemen ara" },
    { icon: "chat" as const, label: "WhatsApp", sub: "Mesaj gönder" },
    { icon: "mail" as const, label: "İletişim Formu", sub: "Teklif al" },
  ];
  const span = Math.max(10, frames * 0.24);
  const active = Math.min(2, Math.floor(Math.max(0, f - 10) / span));
  return (
    <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center" }}>
      <div style={{ width: "88%", borderRadius: 22 * u, background: "rgba(255,255,255,.96)", boxShadow: cardShadow(u), padding: 22 * u, boxSizing: "border-box" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 * u, marginBottom: 14 * u }}>
          <div style={{ width: 12 * u, height: 12 * u, borderRadius: "50%", background: BRAND.magenta }} />
          <span style={{ fontFamily: FONT_SANS, fontWeight: 900, fontSize: 20 * u, color: BRAND.ink }}>BİZE ULAŞIN</span>
        </div>
        {rows.map((r, i) => {
          const isActive = i === active && f > 8;
          const done = i < active;
          return (
            <div key={r.label} style={{ display: "flex", alignItems: "center", gap: 14 * u, padding: `${12 * u}px ${14 * u}px`, marginTop: i ? 12 * u : 0, borderRadius: 14 * u, background: isActive ? "rgba(180,34,141,.1)" : "#f6f2fb", border: `${2 * u}px solid ${isActive ? BRAND.magenta : "transparent"}`, transform: `scale(${isActive ? 1.03 : 1})`, boxShadow: isActive ? `0 0 ${20 * u}px ${BRAND.magenta}66` : "none", transition: "none" }}>
              <div style={{ width: 46 * u, height: 46 * u, borderRadius: 12 * u, background: isActive || done ? BRAND_GRADIENT : "#e7dff2", display: "flex", alignItems: "center", justifyContent: "center" }}>
                {r.icon === "phone" ? <IconPhone color={isActive || done ? "#fff" : BRAND.purple} size={26 * u} /> : r.icon === "chat" ? <IconChat color={isActive || done ? "#fff" : BRAND.purple} size={26 * u} /> : <IconMail color={isActive || done ? "#fff" : BRAND.purple} size={26 * u} />}
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontFamily: FONT_SANS, fontWeight: 800, fontSize: 20 * u, color: BRAND.ink }}>{r.label}</div>
                <div style={{ fontFamily: FONT_SANS, fontWeight: 600, fontSize: 14 * u, color: "#7a6f8c" }}>{r.sub}</div>
              </div>
              <div style={{ width: 34 * u, height: 34 * u, borderRadius: "50%", background: done ? BRAND.mint : isActive ? BRAND.magenta : "#e2d9ef", display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontFamily: FONT_SANS, fontWeight: 900, fontSize: 18 * u }}>{done ? "✓" : isActive ? "→" : ""}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

/* --------------------- 5: SONUÇ (analiz paneli) --------------------- */
const DashboardVisual: React.FC<{ u: number; frames: number }> = ({ u, frames }) => {
  const f = useCurrentFrame();
  const draw = interpolate(f, [8, Math.max(12, frames * 0.7)], [0, 1], clamp);
  const kpis = [
    { k: "ZİYARET", v: Math.round(interpolate(f, [6, 60], [0, 12.4], clamp) * 10) / 10 + "K" },
    { k: "DÖNÜŞÜM", v: "%" + Math.round(interpolate(f, [6, 60], [0, 38], clamp)) },
    { k: "GELİR", v: "₺" + Math.round(interpolate(f, [6, 60], [0, 84], clamp)) + "K" },
  ];
  return (
    <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center" }}>
      <div style={{ width: "92%", height: "92%", borderRadius: 22 * u, background: "rgba(16,13,22,.72)", border: `${1.5 * u}px solid rgba(255,255,255,.18)`, boxShadow: cardShadow(u), padding: 20 * u, boxSizing: "border-box", backdropFilter: "blur(6px)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 * u }}>
          <div style={{ width: 10 * u, height: 10 * u, borderRadius: "50%", background: BRAND.mint }} />
          <span style={{ fontFamily: FONT_SANS, fontWeight: 800, fontSize: 18 * u, color: "#fff", letterSpacing: 2 * u }}>SİTE ANALİZİ</span>
          <span style={{ marginLeft: "auto", color: BRAND.lilac, fontFamily: FONT_SANS, fontWeight: 700, fontSize: 13 * u }}>CANLI</span>
        </div>
        <div style={{ display: "flex", gap: 12 * u, marginTop: 14 * u }}>
          {kpis.map((x) => (
            <div key={x.k} style={{ flex: 1, borderRadius: 14 * u, padding: `${12 * u}px`, background: "rgba(255,255,255,.06)", border: `${1 * u}px solid rgba(255,255,255,.1)` }}>
              <div style={{ fontFamily: FONT_SANS, fontWeight: 700, fontSize: 12 * u, color: BRAND.lilac, letterSpacing: 1 * u }}>{x.k}</div>
              <div style={{ fontFamily: FONT_SANS, fontWeight: 900, fontSize: 28 * u, color: "#fff", marginTop: 4 * u }}>{x.v}</div>
            </div>
          ))}
        </div>
        <div style={{ marginTop: 14 * u, height: "46%", borderRadius: 14 * u, background: "rgba(255,255,255,.04)", border: `${1 * u}px solid rgba(255,255,255,.08)`, padding: 12 * u, boxSizing: "border-box" }}>
          <svg width="100%" height="100%" viewBox="0 0 300 120" preserveAspectRatio="none">
            <defs>
              <linearGradient id="ln" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0" stopColor={BRAND.purple} />
                <stop offset="1" stopColor={BRAND.magenta} />
              </linearGradient>
            </defs>
            {[30, 60, 90].map((y) => <line key={y} x1="0" y1={y} x2="300" y2={y} stroke="rgba(255,255,255,.09)" strokeWidth="1" />)}
            <polyline points="0,96 40,84 80,88 120,62 160,66 200,40 240,44 300,14" fill="none" stroke="url(#ln)" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - draw} />
            <polyline points="0,96 40,84 80,88 120,62 160,66 200,40 240,44 300,14" fill="none" stroke={BRAND.lilac} strokeWidth="1" opacity={0.25} />
          </svg>
        </div>
        <div style={{ display: "flex", gap: 8 * u, marginTop: 12 * u, alignItems: "flex-end", height: "18%" }}>
          {[0.5, 0.72, 0.6, 0.9, 0.78, 1].map((h, i) => (
            <div key={i} style={{ flex: 1, height: `${h * draw * 100}%`, borderRadius: 5 * u, background: i === 5 ? BRAND.magenta : `rgba(217,184,255,${0.25 + i * 0.1})` }} />
          ))}
        </div>
      </div>
    </div>
  );
};

/* --------------------------- dağıtıcı --------------------------- */
export const SceneVisual: React.FC<{ index: number; frames: number; width: number; height: number }> = ({ index, frames, width, height }) => {
  const u = unit(width, height);
  const boxW = width * 0.84;
  const boxH = height * 0.44;
  let inner: React.ReactNode = null;
  if (index === 0) inner = <HookVisual u={u} />;
  else if (index === 1) inner = <CuriosityVisual u={u} />;
  else if (index === 2) inner = <SplitVisual u={u} frames={frames} />;
  else if (index === 3) inner = <MobileVisual u={u} />;
  else if (index === 4) inner = <ContactVisual u={u} frames={frames} />;
  else if (index === 5) inner = <DashboardVisual u={u} frames={frames} />;
  if (!inner) return null;
  return (
    <div style={{ position: "absolute", left: (width - boxW) / 2, top: height * 0.315, width: boxW, height: boxH }}>
      {inner}
    </div>
  );
};
