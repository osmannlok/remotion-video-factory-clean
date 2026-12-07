import type React from "react";
import type { TemplateId } from "../../core/schema";
import type { SceneProps } from "../components/common";
import { Cinematic } from "./cinematic";
import { Documentary } from "./documentary";
import { DynamicSocial } from "./dynamic-social";
import { Editorial } from "./editorial";
import { Educational } from "./educational";
import { Minimal } from "./minimal";
import { ModernTypography } from "./modern-typography";
import { MotionGraphics } from "./motion-graphics";
import { NewsInfo } from "./news-info";
import { ProductShowcase } from "./product-showcase";
import { Storytelling } from "./storytelling";

/**
 * Şablon kayıt defteri. Yeni şablon eklemek için:
 *  1) src/remotion/templates/<ad>.tsx dosyası oluşturun (SceneProps alan bir bileşen)
 *  2) core/schema.ts içindeki TEMPLATE_IDS ve scene-engine/templateMeta.ts'e ekleyin
 *  3) Aşağıya bir satır ekleyin. Mevcut şablonlar etkilenmez.
 */
export const TEMPLATES: Record<TemplateId, React.FC<SceneProps>> = {
  cinematic: Cinematic,
  documentary: Documentary,
  "modern-typography": ModernTypography,
  minimal: Minimal,
  "dynamic-social": DynamicSocial,
  "news-info": NewsInfo,
  "product-showcase": ProductShowcase,
  educational: Educational,
  storytelling: Storytelling,
  "motion-graphics": MotionGraphics,
  editorial: Editorial,
};
