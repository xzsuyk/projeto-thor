/** Mede o tempo entre quadros do 3D com o processador freado, para imitar um celular. Uso: node scripts/qa/ritmo.ts [freio=5] [base] [rotas,separadas] */
import { mkdirSync, rmdirSync, statSync } from 'node:fs';
import { setTimeout as esperar } from 'node:timers/promises';
import { chromium } from 'playwright-core';

const freio = Number(process.argv[2] ?? 5);
const base = process.argv[3] ?? 'http://localhost:5173/';
const TRAVA = '.tmp/foto.trava';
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
const ctx = await nav.newContext({ viewport: { width: 393, height: 873 }, deviceScaleFactor: 2.75, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
for (const rota of (process.argv[4] ?? 'hoje,exercicio/agachamento,exercicio/desenvolvimento-polia,exercicio/leg-press').split(',')) {
  const p = await ctx.newPage();
  const cdp = await ctx.newCDPSession(p);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: freio });
  const t0 = Date.now();
  await p.goto(`${base}#/${rota}`);
  await p.waitForFunction(() => document.querySelector<HTMLElement>('.visor')?.dataset.pronto === '1', undefined, { timeout: 40000 });
  const abriu = Date.now() - t0;
  const q = await p.evaluate(async () => {
    const d: number[] = [];
    let antes = 0;
    const fim = performance.now() + 3500;
    await new Promise<void>((ok) => {
      const passo = (t: number): void => {
        if (antes) d.push(t - antes);
        antes = t;
        if (performance.now() < fim) requestAnimationFrame(passo);
        else ok();
      };
      requestAnimationFrame(passo);
    });
    d.sort((a, b) => a - b);
    return { quadros: d.length, meio: d[d.length >> 1], p95: d[Math.floor(d.length * 0.95)] };
  });
  await cdp.send('Profiler.enable');
  await cdp.send('Profiler.start');
  await p.waitForTimeout(1500);
  const { profile } = (await cdp.send('Profiler.stop')) as { profile: { nodes: { id: number; callFrame: { functionName: string } }[]; samples: number[]; timeDeltas: number[] } };
  const nome = new Map(profile.nodes.map((n) => [n.id, n.callFrame.functionName]));
  const soma = new Map<string, number>();
  let total = 0;
  profile.samples.forEach((s, i) => {
    const n = nome.get(s) || 'anônima';
    total += profile.timeDeltas[i];
    soma.set(n, (soma.get(n) ?? 0) + profile.timeDeltas[i]);
  });
  const topo = [...soma].filter(([n]) => !/^\((idle|program|root)\)$/.test(n)).sort((a, b) => b[1] - a[1]).slice(0, 5);
  console.log(`${rota}: abriu em ${abriu} ms, ${(q.quadros / 3.5).toFixed(0)} quadros/s, meio ${q.meio.toFixed(1)} ms, 95% até ${q.p95.toFixed(1)} ms, livre ${(((soma.get('(idle)') ?? 0) / total) * 100).toFixed(0)}% | ${topo.map(([n, t]) => `${n} ${((t / total) * 100).toFixed(0)}%`).join(', ')}`);
  await p.close();
}
await nav.close();
