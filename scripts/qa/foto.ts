/**
 * Abre páginas do servidor de desenvolvimento e salva PNGs, tudo em um navegador só.
 * Uso: node scripts/qa/foto.ts "<caminho>=><saida.png>[@larguraxaltura]" ...
 * A página avisa que terminou com window.__pronto = true.
 */
import { mkdirSync, rmdirSync, statSync } from 'node:fs';
import { setTimeout as esperar } from 'node:timers/promises';
import { chromium } from 'playwright-core';

// Um navegador por vez: quem chega depois espera a vez.
const TRAVA = '.tmp/foto.trava';
mkdirSync('.tmp', { recursive: true });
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

const pedidos = process.argv.slice(2).map((a) => {
  const [caminho, resto] = a.split('=>');
  const [saida, tam = '1800x900'] = resto.split('@');
  const [w, h] = tam.split('x').map(Number);
  return { caminho, saida, w, h };
});
const nav = await chromium.launch({ channel: 'msedge', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
await Promise.all(
  pedidos.map(async ({ caminho, saida, w, h }) => {
    const pag = await nav.newPage({ viewport: { width: w, height: h } });
    pag.on('console', (m) => {
      if ((m.type() === 'error' || m.type() === 'warning') && !m.text().includes('404')) console.log(saida, m.type(), m.text());
    });
    pag.on('pageerror', (e) => console.log(saida, 'erro', e.message));
    await pag.goto(`http://localhost:5173/${caminho}`);
    await pag.waitForFunction('window.__pronto === true', undefined, { timeout: 25000 }).catch(() => console.log(saida, 'não ficou pronto'));
    await pag.screenshot({ path: saida });
    await pag.close();
  }),
);
await nav.close();
