/**
 * Abre o app em tamanho de celular (393 x 873, toque) e salva fotos das telas.
 * Uso: node scripts/qa/tela.ts [--dados] [--larg=393] [--alt=873] [--inteira] [--juntas] [--base=http://localhost:5173/] "<rota>[ :: <javascript antes da foto>]=>nome" ...
 * --dados preenche o banco do navegador de teste com oito semanas de exemplo (qa/semear.ts).
 * --juntas abre quatro telas ao mesmo tempo. Só serve quando uma não depende do que a outra gravou.
 * As fotos vão para .tmp/telas/<nome>.png. Mostra erros do console e largura que estoura a tela.
 */
import { mkdirSync, rmdirSync, statSync } from 'node:fs';
import { setTimeout as esperar } from 'node:timers/promises';
import { chromium } from 'playwright-core';

const args = process.argv.slice(2);
const op = (n: string, padrao: string): string => args.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3) ?? padrao;
const tem = (n: string): boolean => args.includes(`--${n}`);
const base = op('base', 'http://localhost:5173/');
const [w, h] = [Number(op('larg', '393')), Number(op('alt', '873'))];
const pedidos = args
  .filter((a) => !a.startsWith('--'))
  .map((a) => {
    const i = a.lastIndexOf('=>');
    const [rota, js = ''] = a.slice(0, i).split(' :: ');
    return { rota: rota.trim(), js, nome: a.slice(i + 2) };
  });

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
const ctx = await nav.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'pt-BR', timezoneId: 'America/Sao_Paulo', serviceWorkers: 'block' });
if (tem('dados')) {
  const p = await ctx.newPage();
  await p.goto(`${base}qa/semear.html`);
  await p.waitForFunction('window.__pronto === true', undefined, { timeout: 30000 });
  await p.close();
}
async function fotografar({ rota, js, nome }: (typeof pedidos)[number]): Promise<void> {
  const p = await ctx.newPage();
  p.on('console', (m) => {
    if ((m.type() === 'error' || m.type() === 'warning') && !m.text().includes('X4008') && !m.text().includes('GPU stall')) console.log(nome, m.type(), m.text().slice(0, 400));
  });
  p.on('pageerror', (e) => console.log(nome, 'erro', e.message.slice(0, 400)));
  await p.goto(`${base}#/${rota}`);
  await p.waitForFunction(() => document.querySelector('.tela')?.childElementCount && !document.querySelector('.esqueleto') && [...document.querySelectorAll('.visor')].every((v) => (v as HTMLElement).dataset.pronto === '1'), undefined, { timeout: 25000 }).catch(() => console.log(nome, 'a tela não terminou de carregar em 25 s'));
  await p.waitForTimeout(500);
  if (js) {
    const r = await p.evaluate(`(async () => { ${js} })()`).catch((e: Error) => `erro: ${e.message.slice(0, 300)}`);
    if (r !== undefined && r !== null) console.log(nome, 'resposta', JSON.stringify(r));
    await p.waitForTimeout(700);
  }
  const estouro = await p.evaluate(() => {
    const L = document.documentElement.clientWidth;
    const fora = [...document.querySelectorAll('body *')].filter((e) => {
      const r = e.getBoundingClientRect();
      return r.width > 0 && (r.right > L + 1 || r.left < -1) && !e.closest('.rolo, .avisos, canvas, svg, [data-rola]');
    });
    return document.documentElement.scrollWidth > L + 1 ? fora.slice(0, 4).map((e) => `${e.tagName.toLowerCase()}.${(e as HTMLElement).className}`) : [];
  });
  if (estouro.length) console.log(nome, 'passa da largura da tela:', estouro.join(' | '));
  await p.screenshot({ path: `.tmp/telas/${nome}.png`, fullPage: tem('inteira') });
  await p.close();
}
const fila = [...pedidos];
const trabalhar = async (): Promise<void> => {
  for (let q = fila.shift(); q; q = fila.shift()) await fotografar(q);
};
await Promise.all(Array.from({ length: tem('juntas') ? 4 : 1 }, trabalhar));
await nav.close();
