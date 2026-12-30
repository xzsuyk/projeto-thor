/** Grava .tmp/previa.bin para a página qa/previa.html. Só para conferência visual. */
import { mkdirSync, writeFileSync } from 'node:fs';

export function gravarPrevia(p: { pos: Float32Array; nor: Float32Array; ind: Uint32Array; cor?: Uint8Array }, nome = 'previa'): void {
  const nv = p.pos.length / 3;
  const topo = new Uint32Array([nv, p.ind.length, p.cor ? 1 : 0]);
  const partes = [topo, p.pos, p.nor, p.ind, ...(p.cor ? [p.cor] : [])].map((a) => new Uint8Array(a.buffer, a.byteOffset, a.byteLength));
  mkdirSync('.tmp', { recursive: true });
  writeFileSync(`.tmp/${nome}.bin`, Buffer.concat(partes));
}
