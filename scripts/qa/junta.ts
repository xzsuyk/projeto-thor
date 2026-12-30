/** Junta imagens quaisquer em uma folha. Uso: node scripts/qa/junta.ts <saida.png> <largura> <colunas> <imagem> [imagem...] */
import sharp from 'sharp';

const [saida, larg, col, ...arquivos] = process.argv.slice(2);
const w = Number(larg);
const n = Number(col);
const partes = await Promise.all(
  arquivos.map(async (a) => {
    const { data, info } = await sharp(a).resize({ width: w }).png().toBuffer({ resolveWithObject: true });
    return { data, h: info.height };
  }),
);
const camadas: { input: Buffer; left: number; top: number }[] = [];
let y = 0;
for (let i = 0; i < partes.length; i += n) {
  const linha = partes.slice(i, i + n);
  linha.forEach((p, k) => camadas.push({ input: p.data, left: k * (w + 6), top: y }));
  y += Math.max(...linha.map((p) => p.h)) + 6;
}
await sharp({ create: { width: Math.min(n, partes.length) * (w + 6), height: y, channels: 3, background: '#444' } })
  .composite(camadas)
  .png()
  .toFile(saida);
