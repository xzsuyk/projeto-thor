/** Junta as capas das animações em duas imagens: docs/3d-plano.jpg e docs/3d-trocas.jpg. Uso: node scripts/folha-3d.ts */
import sharp from 'sharp';
import { EXERCICIOS } from '../src/dados/exercicios/index.ts';
import { TREINOS } from '../src/dados/treinos.ts';
import { EXERCICIOS_ALTERNATIVOS, type ExercicioId } from '../src/dominio/ids.ts';

const LADO = 300;
const VAO = 10;
const DIAS: Record<string, string> = { 'superior-a': 'Segunda', 'inferior-a': 'Terça', 'superior-b': 'Quinta', 'inferior-b': 'Sexta' };

async function montar(saida: string, colunas: number, grupos: { titulo: string; ids: readonly ExercicioId[] }[]): Promise<void> {
  const larg = colunas * (LADO + VAO) + VAO;
  const camadas: { input: Buffer; left: number; top: number }[] = [];
  let y = VAO;
  const texto = (t: string, w: number, h: number, tam: number, cor: string): Buffer =>
    Buffer.from(`<svg width="${w}" height="${h}"><text x="4" y="${h * 0.7}" font-family="Segoe UI" font-weight="600" font-size="${tam}" fill="${cor}">${t.replace(/&/g, '&amp;')}</text></svg>`);
  for (const { titulo, ids } of grupos) {
    camadas.push({ input: texto(titulo, larg - VAO, 54, 32, '#7ad7ff'), left: VAO, top: y });
    y += 54;
    for (const [i, id] of ids.entries()) {
      const left = VAO + (i % colunas) * (LADO + VAO);
      const top = y + Math.floor(i / colunas) * (LADO + 46);
      camadas.push({ input: await sharp(`public/capas/${id}.webp`).resize(LADO, LADO).toBuffer(), left, top });
      camadas.push({ input: texto(EXERCICIOS[id].nomeCurto, LADO, 36, 20, '#e9f0f7'), left, top: top + LADO });
    }
    y += Math.ceil(ids.length / colunas) * (LADO + 46) + VAO;
  }
  await sharp({ create: { width: larg, height: y, channels: 3, background: '#0b1017' } }).composite(camadas).jpeg({ quality: 86 }).toFile(saida);
}
await Promise.all([
  montar('docs/3d-plano.jpg', 5, TREINOS.map((t) => ({ titulo: `${DIAS[t.id] ?? ''}: ${t.nome}`, ids: t.itens.map((i) => i.exercicio) }))),
  montar('docs/3d-trocas.jpg', 8, [{ titulo: 'Trocas: máquina, halter e polia', ids: EXERCICIOS_ALTERNATIVOS }]),
]);
