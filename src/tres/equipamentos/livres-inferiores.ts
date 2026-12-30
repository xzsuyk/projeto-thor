/** Smith e coluna de apoio. Medidas reais em metros. */
import { Group } from 'three';
import type { V3 } from '../esqueleto.ts';
import { Montagem } from '../kit.ts';
import { RAIO_BARRA, anilha, carregar } from './livres.ts';

/** Trilhos do Smith: a barra corre em z = 0, entre x = -0,60 e 0,60. */
const TRILHO = 0.6;

export interface Smith {
  /** Leva a barra até a altura y, já solta dos ganchos. */
  barra(y: number): void;
}

/** Smith de trilhos verticais. Colunas com pinos em +Z, na frente de quem agacha. `altura` = topo dos batentes de segurança. `vira: 180` põe as colunas atrás. */
export function smith(pai: Group, o: { altura?: number; vira?: number; kgs?: readonly number[] } = {}): Smith {
  const m = new Montagem('smith');
  const seg = o.altura ?? 0.8;
  const TOPO = 2.14;
  for (const s of [-1, 1]) {
    const x = s * TRILHO;
    // Base, trilho cromado e coluna dupla com os pinos dos ganchos.
    m.perfil('aco', [x, 0.035, -0.42], [x, 0.035, 0.78], 0.09, 0.07);
    m.caixa('borracha', [x, 0.03, -0.425], [0.094, 0.06, 0.03]);
    m.tubo('cromo', [x, 0.07, 0], [x, TOPO, 0], 0.015, { lados: 20 });
    m.tubo('borracha', [x, 0.07, 0], [x, 0.13, 0], 0.028);
    m.tubo('aco', [x, 0.06, 0.13], [x, TOPO, 0.13], 0.032);
    m.tubo('aco', [x, 0.06, 0.2], [x, TOPO, 0.2], 0.032);
    m.caixa('aco', [x, TOPO + 0.03, 0.1], [0.1, 0.09, 0.3], { canto: 0.02 });
    for (let y = 0.3; y < 2; y += 0.14) {
      m.tubo('cromo', [x - s * 0.028, y, 0.13], [x - s * 0.085, y, 0.13], 0.009);
      m.tubo('acoClaro', [x - s * 0.085, y, 0.13], [x - s * 0.091, y, 0.13], 0.014);
    }
    // Batente: anel no trilho, preso ao pino da coluna.
    m.tubo('detalhe', [x, seg - 0.07, 0], [x, seg - 0.018, 0], 0.03);
    m.tubo('borracha', [x, seg - 0.018, 0], [x, seg, 0], 0.03);
    m.perfil('detalhe', [x, seg - 0.045, 0.02], [x, seg - 0.045, 0.11], 0.03, 0.022);
    // Coluna de trás com porta-anilhas.
    m.curva('aco', [[x, 0.06, 0.72], [x, 1.2, 0.7], [x, 1.78, 0.66], [x, 2.02, 0.48], [x, 2.08, 0.22]], 0.034);
    for (const [y, kg] of [[0.42, 10], [0.95, 5]] as const) {
      m.tubo('cromo', [x, y, 0.71], [x + s * 0.21, y, 0.71], 0.024);
      anilha(m, kg, [x + s * 0.075, y, 0.71], [s, 0, 0]);
    }
  }
  m.curva('aco', [[-TRILHO, TOPO - 0.02, 0.2], [-0.35, TOPO + 0.07, 0.2], [0, TOPO + 0.1, 0.2], [0.35, TOPO + 0.07, 0.2], [TRILHO, TOPO - 0.02, 0.2]], 0.034);
  m.curva('aco', [[-TRILHO, 1.62, 0.68], [-0.3, 1.71, 0.69], [0, 1.74, 0.69], [0.3, 1.71, 0.69], [TRILHO, 1.62, 0.68]], 0.03);
  m.perfil('aco', [-TRILHO, 0.035, 0.73], [TRILHO, 0.035, 0.73], 0.07, 0.07);
  const g = new Group();
  g.rotation.y = ((o.vira ?? 0) * Math.PI) / 180;
  g.add(m.fechar());
  pai.add(g);

  const b = new Montagem('barra-smith', false, ['ferro', 'acoClaro', 'aco']);
  b.tubo('cromo', [-0.56, 0, 0], [0.56, 0, 0], RAIO_BARRA, { pega: true, lados: 20 });
  for (const s of [-1, 1]) {
    // Carrinho em volta do trilho (oco: corre por fora do cromado).
    b.torno('acoClaro', [s * TRILHO, 0, 0], [0, 1, 0], [[0.0165, -0.075], [0.027, -0.075], [0.027, 0.075], [0.0165, 0.075], [0.0165, -0.075]], { fantasma: true, lados: 28 });
    b.tubo('aco', [s * 0.55, 0, 0], [s * 0.578, 0, 0], 0.03, { fantasma: true });
    b.tubo('aco', [s * 0.622, 0, 0], [s * 0.67, 0, 0], 0.03, { fantasma: true });
    // Gancho giratório, virado para longe dos pinos.
    b.caixa('detalhe', [s * 0.53, 0, 0], [0.012, 0.06, 0.05], { fantasma: true });
    b.perfil('detalhe', [s * 0.53, 0.015, 0.01], [s * 0.53, 0.085, 0.045], 0.012, 0.028, { fantasma: true });
    b.perfil('detalhe', [s * 0.53, 0.08, 0.035], [s * 0.53, 0.062, 0.085], 0.012, 0.022, { fantasma: true });
    b.tubo('cromo', [s * 0.67, 0, 0], [s * 0.98, 0, 0], 0.025, { lados: 24 });
    const d = carregar(b, o.kgs ?? [15], [s * 0.69, 0, 0], [s, 0, 0]);
    b.tubo('detalhe', [s * (0.692 + d), 0, 0], [s * (0.715 + d), 0, 0], 0.033);
  }
  g.add(b.fechar());
  return { barra: (y) => void b.por([0, y, 0]) };
}

/** Coluna de parede para apoiar a mão. A face de trás fica em `pos[2]`. */
export function coluna(pai: Group, pos: V3): Montagem {
  const m = new Montagem('coluna');
  m.caixa('aco', [pos[0], 1.05, pos[2] + 0.09], [0.24, 2.1, 0.18], { canto: 0.012 });
  m.caixa('ferro', [pos[0], 0.05, pos[2] + 0.09], [0.26, 0.1, 0.2]);
  pai.add(m.fechar());
  return m;
}
