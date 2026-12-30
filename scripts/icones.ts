/** Desenha os ícones do app em public/icones: raio na frente de uma anilha. Uso: node scripts/icones.ts */
import { mkdirSync, writeFileSync } from 'node:fs';
import sharp from 'sharp';

const PASTA = 'public/icones';
const RAIO = 'M300 60 L138 282 L232 282 L200 452 L374 220 L274 220 Z';

/** `escala` menor deixa a margem que o Android corta nos ícones de máscara. */
function desenho({ cheio, escala }: { cheio: boolean; escala: number }): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
<defs>
<linearGradient id="f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1b2c42"/><stop offset="1" stop-color="#0b1017"/></linearGradient>
<linearGradient id="p" x1="0" y1="0" x2="0.4" y2="1"><stop offset="0" stop-color="#4b6687"/><stop offset="1" stop-color="#22334a"/></linearGradient>
<linearGradient id="r" x1="0.3" y1="0" x2="0.6" y2="1"><stop offset="0" stop-color="#c4efff"/><stop offset="0.5" stop-color="#7ad7ff"/><stop offset="1" stop-color="#46b4e6"/></linearGradient>
</defs>
<rect width="512" height="512" rx="${cheio ? 0 : 112}" fill="url(#f)"/>
<g transform="translate(256 256) scale(${escala}) translate(-256 -256)">
<circle cx="256" cy="256" r="172" fill="none" stroke="url(#p)" stroke-width="52"/>
<circle cx="256" cy="256" r="190" fill="none" stroke="#0b1017" stroke-opacity="0.45" stroke-width="5"/>
<circle cx="256" cy="256" r="98" fill="none" stroke="#2c4059" stroke-width="10"/>
<path d="${RAIO}" fill="#0b1017" stroke="#101a27" stroke-width="44" stroke-linejoin="miter" stroke-miterlimit="3"/>
<path d="${RAIO}" fill="url(#r)"/>
</g>
</svg>`;
}

mkdirSync(PASTA, { recursive: true });
const normal = desenho({ cheio: false, escala: 0.98 });
const mascara = desenho({ cheio: true, escala: 0.92 });
writeFileSync(`${PASTA}/icone.svg`, normal);
for (const lado of [192, 512]) {
  await sharp(Buffer.from(normal), { density: 300 }).resize(lado).png({ compressionLevel: 9 }).toFile(`${PASTA}/icone-${lado}.png`);
  await sharp(Buffer.from(mascara), { density: 300 }).resize(lado).png({ compressionLevel: 9 }).toFile(`${PASTA}/icone-mascara-${lado}.png`);
}
