/**
 * Confere e fotografa animações. Precisa do servidor de desenvolvimento na porta 5173.
 * Uso: node scripts/qa/fotografar.ts <id> [<id> ...] | todos  [--extra="vistas=0,90,180&us=0,0.5,1"] [--tam=1600x900]
 * Salva .tmp/ex/<id>.png e mostra o resultado da conferência numérica.
 */
import { spawnSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { EXERCICIOS_ALTERNATIVOS, EXERCICIOS_PRINCIPAIS } from '../../src/dominio/ids.ts';

const args = process.argv.slice(2);
const op = (n: string) => args.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3);
let ids = args.filter((a) => !a.startsWith('--'));
if (ids[0] === 'todos') ids = [...EXERCICIOS_PRINCIPAIS, ...EXERCICIOS_ALTERNATIVOS];
mkdirSync('.tmp/ex', { recursive: true });
const c = spawnSync(process.execPath, ['scripts/qa/conferir.ts', ...ids], { encoding: 'utf8' });
console.log(c.stdout.trim());
if (c.stderr.trim()) console.log(c.stderr.trim().split('\n').slice(0, 12).join('\n'));
const extra = op('extra');
for (let i = 0; i < ids.length; i += 6) {
  const lote = ids.slice(i, i + 6).map((id) => `qa/exercicio.html?id=${id}${extra ? `&${extra}` : ''}=>.tmp/ex/${id}${op('nome') ?? ''}.png@${op('tam') ?? '1600x900'}`);
  const f = spawnSync(process.execPath, ['scripts/qa/foto.ts', ...lote], { encoding: 'utf8' });
  const t = (f.stdout + f.stderr).split('\n').filter((l) => l && !l.includes('X4008'));
  if (t.length) console.log(t.join('\n'));
}
