/**
 * Confere o build de verdade: instala o service worker, corta a internet e abre o app de novo.
 * Uso: npm run build, depois npm run preview (porta 4173), depois node scripts/qa/offline.ts [endereço publicado]
 */
import { mkdirSync, rmdirSync, statSync } from 'node:fs';
import { setTimeout as esperar } from 'node:timers/promises';
import { chromium, type Page } from 'playwright-core';

const BASE = process.argv.slice(2).find((a) => a.startsWith('http')) ?? 'http://localhost:4173/';
const ROTAS = ['hoje', 'treino', 'treino/superior-b', 'exercicio/leg-press', 'exercicio/graviton', 'exercicio/crossover', 'exercicio/afundo-halteres', 'maquinas', 'maquina/smith', 'maquina/hack?ver=3d', 'comida', 'compras', 'progresso', 'biblioteca', 'ajustes', 'creditos'];

const TRAVA = '.tmp/foto.trava';
mkdirSync('.tmp/telas', { recursive: true });
for (;;) {
  try {
    mkdirSync(TRAVA);
    break;
  } catch {
    try {
      if (Date.now() - statSync(TRAVA).mtimeMs > 120_000) rmdirSync(TRAVA);
    } catch {
      /* outro processo já soltou */
    }
    await esperar(200);
  }
}
process.on('exit', () => {
  try {
    rmdirSync(TRAVA);
  } catch {
    /* já solta */
  }
});

const nav = await chromium.launch({ channel: 'msedge', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const ctx = await nav.newContext({ viewport: { width: 393, height: 873 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'pt-BR', timezoneId: 'America/Sao_Paulo' });
const falhas: string[] = [];
async function abrir(): Promise<{ p: Page; em: { onde: string } }> {
  const p = await ctx.newPage();
  const em = { onde: 'com internet' };
  p.on('requestfailed', (r) => falhas.push(`${em.onde}: não carregou ${r.url()}`));
  p.on('response', (r) => r.status() >= 400 && falhas.push(`${em.onde}: ${r.status()} ${r.url()}`));
  p.on('pageerror', (e) => falhas.push(`${em.onde}: erro ${e.message.slice(0, 300)}`));
  p.on('console', (m) => m.type() === 'error' && falhas.push(`${em.onde}: console ${m.text().slice(0, 300)}`));
  return { p, em };
}
const { p } = await abrir();

const t0 = Date.now();
await p.goto(BASE);
await p.evaluate(() => navigator.serviceWorker.ready.then(() => undefined));
const guardados = await p.evaluate(async () => {
  let n = 0;
  for (const nome of await caches.keys()) n += (await (await caches.open(nome)).keys()).length;
  return n;
});
console.log(`service worker pronto em ${((Date.now() - t0) / 1000).toFixed(1)} s, ${guardados} arquivos guardados`);

await ctx.setOffline(true);
await p.close();
async function conferir(p: Page, em: { onde: string }, rota: string): Promise<void> {
  em.onde = `sem internet, ${rota}`;
  await p.goto(`${BASE}#/${rota}`);
  const ok = await p
    .waitForFunction(() => document.querySelector('.tela')?.childElementCount && !document.querySelector('.esqueleto') && [...document.querySelectorAll('.visor')].every((v) => (v as HTMLElement).dataset.pronto === '1'), undefined, { timeout: 12000 })
    .then(() => true, () => false);
  if (!ok) falhas.push(`${em.onde}: a tela não terminou de carregar`);
  // Rola até o fim para as imagens preguiçosas carregarem.
  const quebradas = await p.evaluate(async () => {
    for (let y = 0; y < document.documentElement.scrollHeight; y += 700) {
      scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 40));
    }
    await new Promise((r) => setTimeout(r, 250));
    return [...document.images].filter((i) => i.complete && !i.naturalWidth).map((i) => i.src);
  });
  falhas.push(...quebradas.map((s) => `${em.onde}: imagem quebrada ${s}`));
}
const fila = [...ROTAS];
await Promise.all(
  Array.from({ length: 4 }, async () => {
    const { p, em } = await abrir();
    for (let rota = fila.shift(); rota; rota = fila.shift()) await conferir(p, em, rota);
  }),
);
await nav.close();
console.log(falhas.length ? [...new Set(falhas)].join('\n') : `Tudo abriu sem internet: ${ROTAS.length} telas, nenhuma falha.`);
process.exitCode = falhas.length ? 1 : 0;
