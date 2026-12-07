import type { CSSProperties } from "react";
import type { Scene, Settings } from "../../core/schema";

export interface SceneProps {
  scene: Scene;
  settings: Settings;
  /** Sahnenin kare sayısı */
  frames: number;
  fps: number;
  width: number;
  height: number;
  index: number;
  total: number;
}

export const FONT_SANS = '"Noto Sans", "Inter", "DejaVu Sans", "Liberation Sans", Arial, sans-serif';
export const FONT_SERIF = '"Noto Serif", "DejaVu Serif", "Liberation Serif", Georgia, serif';

/** Çözünürlükten bağımsız ölçek birimi (1080 kısa kenar = 1) */
export const unit = (width: number, height: number) => Math.min(width, height) / 1080;

export const fill: CSSProperties = { position: "absolute", inset: 0 };
