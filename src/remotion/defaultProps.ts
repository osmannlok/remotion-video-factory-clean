import { type ProjectFile, ProjectFileSchema, SceneSchema, SettingsSchema } from "../core/schema";

const mk = (i: number, title: string, text: string) =>
  SceneSchema.parse({
    id: `s0${i + 1}`, title, durationSec: 3, startSec: i * 3, endSec: i * 3 + 3, narration: text, onScreenText: title, visualPrompt: title,
    subtitles: [{ start: 0.25, end: 2.7, text }],
  });

/** Studio önizlemesi için küçük örnek (görselsiz, sessiz). Gerçek projeler render-props.json ile yüklenir. */
export const defaultProject: ProjectFile = ProjectFileSchema.parse({
  schemaVersion: 1,
  settings: SettingsSchema.parse({ title: "Önizleme", music: { enabled: false } }),
  scenes: [mk(0, "Merhaba", "Remotion Video Factory önizlemesi."), mk(1, "Sahneler", "Her sahne şablona göre çizilir."), mk(2, "Hazır", "Gerçek projeyi props ile yükleyin.")],
});
