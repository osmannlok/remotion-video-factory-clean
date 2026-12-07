// Remotion yapılandırması — düşük RAM (16 GB) ve GPU'suz çalışma varsayılanları.
// Not: Gerçek render işlemleri src/render/render.ts üzerinden yapılır; bu dosya
// `npm run studio` ve doğrudan `npx remotion ...` komutları için geçerlidir.
import { Config } from "@remotion/cli/config";

Config.setVideoImageFormat("jpeg");
Config.setCodec("h264");
Config.setConcurrency(1); // Varsayılan: tek işlem (RAM koruması)
Config.setOverwriteOutput(true);

// Studio önizlemesi için proje klasörünü public dizin olarak kullanabilirsiniz:
//   VF_PROJECT_DIR=projects/<proje-klasoru> npm run studio
if (process.env.VF_PROJECT_DIR) {
  Config.setPublicDir(process.env.VF_PROJECT_DIR);
}
if (process.env.CHROME_PATH) {
  Config.setBrowserExecutable(process.env.CHROME_PATH);
}
