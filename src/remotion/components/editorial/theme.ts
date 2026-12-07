/**
 * Student coaching markası — sıcak, editoryal palet.
 * Turuncu (#D98A55) YALNIZCA vurgulanan kelimeler için kullanılır.
 */
export const EDIT = {
  cream: "#F5F1E8",
  paper: "#FBF8F1",
  beige: "#E8DFD0",
  beigeDeep: "#DACDB8",
  sage: "#A5B59A",
  sageDeep: "#7C8E71",
  sageSoft: "#C9D3BF",
  charcoal: "#343A36",
  charcoalSoft: "#4C544D",
  charcoalMute: "#6D756D",
  orange: "#D98A55",
  orangeDeep: "#C1733F",
  white: "#FFFFFF",
} as const;

/** Editoryal zeminler: her sahne farklı sıcaklıkta, hepsi aydınlık. */
export const EDIT_BG = {
  paperWarm: `linear-gradient(150deg, ${EDIT.paper} 0%, ${EDIT.cream} 46%, ${EDIT.beige} 100%)`,
  window: `linear-gradient(165deg, #FDFAF3 0%, ${EDIT.cream} 55%, ${EDIT.beigeDeep} 100%)`,
  sageWash: `linear-gradient(160deg, #F2F0E4 0%, ${EDIT.cream} 40%, ${EDIT.sageSoft} 130%)`,
  dusk: `linear-gradient(160deg, ${EDIT.beige} 0%, ${EDIT.cream} 48%, #EFE7D8 100%)`,
} as const;

/** Kağıt dokusu (data-URI gürültü) — doğal, baskı hissi veren ince gren. */
const grainSvg =
  "<svg xmlns='http://www.w3.org/2000/svg' width='220' height='220'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.82' numOctaves='3' stitchTiles='stitch'/><feColorMatrix type='saturate' values='0'/></filter><rect width='220' height='220' filter='url(#n)' opacity='0.42'/></svg>";
export const PAPER_GRAIN = `url("data:image/svg+xml;charset=utf-8,${encodeURIComponent(grainSvg)}")`;

/** Yumuşak, fotoğrafik gölge. */
export const softShadow = (u: number, strength = 0.16) => `0 ${26 * u}px ${64 * u}px rgba(52,58,54,${strength})`;
