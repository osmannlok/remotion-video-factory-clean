/** Şablonların Node tarafındaki üst verisi (React bağımlılığı yok). */
import type { AnimationType, TemplateId, TextAnimation, TransitionType } from "../core/schema";

export interface TemplateMeta {
  id: TemplateId;
  name: string;
  description: string;
  styleHint: string; // görsel üretim istemi için stil
  animations: AnimationType[];
  transitions: TransitionType[];
  textAnimation: TextAnimation;
}

export const TEMPLATE_META: Record<TemplateId, TemplateMeta> = {
  cinematic: {
    id: "cinematic", name: "Cinematic", description: "Sinematik siyah bantlar, yavaş zoom, vinyet",
    styleHint: "cinematic lighting, dramatic, shallow depth of field, film still, 35mm",
    animations: ["kenburns-in", "pan-left", "kenburns-out", "pan-right"], transitions: ["fade", "fade", "zoom"], textAnimation: "fade",
  },
  documentary: {
    id: "documentary", name: "Documentary", description: "Belgesel alt bandı, sakin pan hareketleri",
    styleHint: "documentary photography, natural light, realistic, candid",
    animations: ["pan-right", "kenburns-in", "pan-left", "slow-drift"], transitions: ["fade", "wipe"], textAnimation: "slide-up",
  },
  "modern-typography": {
    id: "modern-typography", name: "Modern Typography", description: "Dev tipografi, kinetik metin, düz renkler",
    styleHint: "abstract minimal background, bold color, graphic design",
    animations: ["slow-drift", "kenburns-out"], transitions: ["slide", "wipe"], textAnimation: "word-reveal",
  },
  minimal: {
    id: "minimal", name: "Minimal", description: "Açık zemin, yuvarlak köşeli kart, ince yazı",
    styleHint: "minimal clean composition, soft light, plenty of negative space",
    animations: ["slow-drift", "kenburns-in"], transitions: ["fade", "fade"], textAnimation: "fade",
  },
  "dynamic-social": {
    id: "dynamic-social", name: "Dynamic Social Media", description: "Hızlı, vurgulu, ilerleme çubuklu sosyal medya stili",
    styleHint: "vibrant colors, high contrast, energetic, eye-catching",
    animations: ["zoom-pulse", "kenburns-in", "pan-left", "zoom-pulse"], transitions: ["slide", "zoom", "wipe"], textAnimation: "word-reveal",
  },
  "news-info": {
    id: "news-info", name: "News & Information", description: "Haber bandı, başlık şeridi, bilgi odaklı",
    styleHint: "photojournalism, clear subject, neutral lighting",
    animations: ["slow-drift", "kenburns-in", "pan-right"], transitions: ["wipe", "slide"], textAnimation: "slide-up",
  },
  "product-showcase": {
    id: "product-showcase", name: "Product Showcase", description: "Ürün odaklı, gradyan zemin, özellik rozetleri",
    styleHint: "studio product photography, clean backdrop, soft shadows, premium",
    animations: ["kenburns-in", "zoom-pulse", "kenburns-out"], transitions: ["zoom", "fade"], textAnimation: "slide-up",
  },
  educational: {
    id: "educational", name: "Educational", description: "Ders slaytı düzeni, adım rozeti, net başlık",
    styleHint: "clear educational illustration, simple, flat, bright",
    animations: ["slow-drift", "kenburns-in"], transitions: ["slide", "fade"], textAnimation: "typewriter",
  },
  storytelling: {
    id: "storytelling", name: "Storytelling", description: "Sıcak tonlar, bölüm etiketleri, yumuşak geçişler",
    styleHint: "storybook atmosphere, warm tones, emotional, painterly",
    animations: ["kenburns-in", "slow-drift", "kenburns-out"], transitions: ["fade", "fade", "zoom"], textAnimation: "fade",
  },
  "motion-graphics": {
    id: "motion-graphics", name: "Motion Graphics", description: "Animasyonlu geometrik şekiller, maske içinde görsel",
    styleHint: "abstract geometric shapes, vector illustration, gradients",
    animations: ["zoom-pulse", "slow-drift", "kenburns-in"], transitions: ["wipe", "zoom", "slide"], textAnimation: "word-reveal",
  },
  editorial: {
    id: "editorial", name: "Editorial (Warm)", description: "Sıcak kağıt zeminler, serif kinetik tipografi, maske geçişleri",
    styleHint: "editorial photography, warm natural light, paper textures, shallow depth of field, cream and sage tones",
    animations: ["slow-drift", "kenburns-in", "zoom-pulse", "kenburns-out"], transitions: ["zoom", "slide", "wipe"], textAnimation: "word-reveal",
  },
};
