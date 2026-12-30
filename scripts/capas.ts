/**
 * Gera as capas em 3D (public/capas): a primeira imagem de cada animação e as miniaturas das listas.
 * Precisa do servidor de desenvolvimento na porta 5173. Uso: node scripts/capas.ts [<id> ...]
 * Rode de novo quando mudar o atleta, a câmera ou uma animação.
 */
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright-core';
import sharp from 'sharp';
import { EXERCICIOS } from '../src/dados/exercicios/index.ts';
import { EQUIPAMENTOS_IDS, EXERCICIOS_ALTERNATIVOS, EXERCICIOS_PRINCIPAIS, type ExercicioId } from '../src/dominio/ids.ts';

const pedidos = process.argv.slice(2) as ExercicioId[];
const ids = pedidos.length ? pedidos : [...EXERCICIOS_PRINCIPAIS, ...EXERCICIOS_ALTERNATIVOS];
mkdirSync('public/capas', { recursive: true });
const nav = await chromium.launch({ channel: 'msedge', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const pag = await nav.newPage();
pag.on('pageerror', (e) => console.log('erro', e.message));
await pag.goto('http://localhost:5173/qa/capa.html');
await pag.waitForFunction('window.__pronto === true');

const tirar = async (o: object): Promise<Buffer> => Buffer.from((await pag.evaluate(`window.capa(${JSON.stringify(o)})`) as string).split(',')[1], 'base64');
let total = 0;
const salvar = async (png: Buffer, nome: string, lado?: number): Promise<void> => {
  const r = await sharp(png).resize(lado ? { width: lado, height: lado } : undefined).webp({ quality: 78, effort: 5 }).toFile(`public/capas/${nome}.webp`);
  total += r.size;
};
let falhas = 0;
for (const id of ids) {
  try {
    await salvar(await tirar({ id, lado: 640, u: undefined }), id);
    await salvar(await tirar({ id, lado: 480, u: 0.85, perto: 0.94 }), `${id}-mini`, 224);
  } catch (e) {
    falhas++;
    console.log(`sem capa: ${id} (${(e as Error).message.split('\n')[0].slice(0, 120)})`);
  }
}
if (!pedidos.length) {
  await salvar(await tirar({ id: null, lado: 760, larg: 640 }), 'atleta');
  // Aparelho sozinho: usa o primeiro exercício do plano que precisa dele.
  for (const eq of EQUIPAMENTOS_IDS) {
    const ex = ids.find((i) => EXERCICIOS[i].equipamentos.includes(eq));
    if (ex) await tirar({ id: ex, lado: 640, u: 0.2, so: true }).then((b) => salvar(b, `eq-${eq}`, 420), () => undefined);
  }
}
await nav.close();
console.log(`${ids.length - falhas} de ${ids.length} exercícios, ${(total / 1024).toFixed(0)} KB`);
