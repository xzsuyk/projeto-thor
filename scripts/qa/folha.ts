/** Junta fotos de .tmp/telas em uma folha só. Uso: node scripts/qa/folha.ts <saida> <largura> <colunas> nome1 nome2 ... */
import sharp from 'sharp';

const [saida, larg, cols, ...nomes] = process.argv.slice(2);
const [w, c] = [Number(larg), Number(cols)];
const fotos = await Promise.all(nomes.map((n) => sharp(`.tmp/telas/${n}.png`).resize(w).toBuffer({ resolveWithObject: true })));
const h = Math.max(...fotos.map((f) => f.info.height));
await sharp({ create: { width: c * (w + 8), height: Math.ceil(nomes.length / c) * (h + 8), channels: 3, background: '#444' } })
  .composite(fotos.map((f, i) => ({ input: f.data, left: (i % c) * (w + 8), top: Math.floor(i / c) * (h + 8) })))
  .png()
  .toFile(`.tmp/telas/${saida}.png`);
