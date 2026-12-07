---
name: remotion-guard
description: Remotion kodu yazmadan/değiştirmeden önce mevcut Remotion Agent Skills kurulumunu incele; varsa üzerine yazma, yoksa resmi yöntemle kurulmasını öner. Remotion bileşeni, kompozisyon veya render kodu düzenlerken kullan.
---

# Remotion skill koruması

Kullanıcıda Remotion resmi skill'i zaten kurulu olabilir (ör. `remotion-best-practices`). ÜZERİNE YAZMA.

1. Mevcut kurulumu SALT OKUMA ile ara (yalnızca listele):
   `ls ~/.claude/skills ~/.agents/skills ~/.config/opencode/skills .opencode/skills .claude/skills .agents/skills 2>/dev/null | grep -i remotion`
2. Bulunursa: o skill'i yükle ve Remotion kodunu onun kurallarına göre yaz. Dosyalarına dokunma, kopyalama, yeniden kurma.
3. Bulunamazsa: kullanıcıya şunu öner (kendin çalıştırma, onay iste): `npx skills add remotion-dev/skills` (veya proje içinde `npx remotion skills add`). Güncelleme: `/remotion-upgrade`.
4. Bu projede Remotion kodu `src/remotion/` altındadır; sürümler `package.json` içinde sabittir (4.0.548). Sürüm yükseltmeden önce kullanıcıya sor.
5. Güncel API'leri kullan (`Html5Audio`, `calculateMetadata`, `staticFile`, `Sequence`); kaldırılmış API'lerden kaçın. Yeni şablon: `src/remotion/templates/index.ts` içindeki yönergeleri izle; mevcut şablonları bozma.
6. Remotion lisansı: bireyler ve en çok 3 çalışanlı şirketler ücretsiz; daha büyük şirketler için Company License gerekir (LICENSE.md → remotion.pro).
