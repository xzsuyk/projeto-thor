/** Pesos livres, bancos e apoios. Medidas reais em metros. */
import { Group } from 'three';
import type { V3 } from '../esqueleto.ts';
import { Montagem, lerp } from '../kit.ts';

/** Raio da pegada: a mão do atleta foi fechada para esta grossura. */
export const RAIO_BARRA = 0.0145;

const ANILHA: Record<number, { r: number; e: number }> = {
  20: { r: 0.225, e: 0.038 },
  15: { r: 0.195, e: 0.034 },
  10: { r: 0.16, e: 0.03 },
  5: { r: 0.115, e: 0.024 },
  2.5: { r: 0.088, e: 0.018 },
};

/** Uma anilha com o eixo em X. Devolve a espessura. */
export function anilha(m: Montagem, kg: number, centro: V3, eixo: V3 = [1, 0, 0]): number {
  const { r, e } = ANILHA[kg] ?? ANILHA[10];
  const h = e / 2;
  m.torno('ferro', centro, eixo, [
    [0.026, -h], [0.05, -h], [0.054, -h * 0.55], [r * 0.78, -h * 0.55], [r * 0.83, -h], [r * 0.97, -h], [r, -h * 0.7],
    [r, h * 0.7], [r * 0.97, h], [r * 0.83, h], [r * 0.78, h * 0.55], [0.054, h * 0.55], [0.05, h], [0.026, h],
  ], { lados: 48 });
  // Friso claro: ajuda a ver a anilha girando e de perfil.
  const v = Math.hypot(...eixo);
  for (const s of [-1, 1]) {
    const c: V3 = [centro[0] + (eixo[0] / v) * h * 0.58 * s, centro[1] + (eixo[1] / v) * h * 0.58 * s, centro[2] + (eixo[2] / v) * h * 0.58 * s];
    m.argola('acoClaro', c, eixo, r * 0.68, 0.0028);
  }
  return e;
}

/** Põe anilhas em um pino, da mais pesada para a mais leve. `inicio` é onde encosta a primeira. */
export function carregar(m: Montagem, kgs: readonly number[], inicio: V3, dir: V3): number {
  let d = 0;
  for (const kg of kgs) {
    const e = (ANILHA[kg] ?? ANILHA[10]).e;
    anilha(m, kg, [inicio[0] + dir[0] * (d + e / 2), inicio[1] + dir[1] * (d + e / 2), inicio[2] + dir[2] * (d + e / 2)], dir);
    d += e + 0.001;
  }
  return d;
}

/** Barra longa de 2,20 m. `kgs` são as anilhas de cada lado. Mova com .por(centro). */
export function barraReta(pai: Group, kgs: readonly number[] = [20]): Montagem {
  const m = new Montagem('barra-reta', false, ['ferro', 'acoClaro']);
  m.tubo('cromo', [-0.655, 0, 0], [0.655, 0, 0], RAIO_BARRA, { pega: true, lados: 20 });
  for (const s of [-1, 1]) {
    m.tubo('acoClaro', [s * 0.655, 0, 0], [s * 0.672, 0, 0], 0.036);
    m.tubo('cromo', [s * 0.672, 0, 0], [s * 1.1, 0, 0], 0.025, { lados: 24 });
    const d = carregar(m, kgs, [s * 0.673, 0, 0], [s, 0, 0]);
    if (d) m.tubo('detalhe', [s * (0.675 + d), 0, 0], [s * (0.7 + d), 0, 0], 0.033);
    // Marca do recartilhado, onde a mão se orienta.
    m.tubo('aco', [s * 0.4045, 0, 0], [s * 0.4105, 0, 0], RAIO_BARRA + 0.0004, { fantasma: true });
  }
  pai.add(m.fechar());
  return m;
}

/** Barra curta de 1,20 m, para rosca. */
export function barraCurta(pai: Group, kgs: readonly number[] = [5, 2.5]): Montagem {
  const m = new Montagem('barra-curta', false, ['ferro', 'acoClaro']);
  m.tubo('cromo', [-0.6, 0, 0], [0.6, 0, 0], RAIO_BARRA, { pega: true, lados: 20 });
  for (const s of [-1, 1]) {
    m.tubo('acoClaro', [s * 0.4, 0, 0], [s * 0.415, 0, 0], 0.026);
    const d = carregar(m, kgs, [s * 0.416, 0, 0], [s, 0, 0]);
    m.tubo('detalhe', [s * (0.417 + d), 0, 0], [s * (0.437 + d), 0, 0], 0.026);
  }
  pai.add(m.fechar());
  return m;
}

/** Halter emborrachado, com o cabo em X. Mova com .por(centro da mão, eixo do cabo). */
export function halter(pai: Group, kg = 12): Montagem {
  const m = new Montagem('halter', false);
  const r = 0.043 + Math.cbrt(kg) * 0.0115;
  const e = 0.03 + Math.cbrt(kg) * 0.0135;
  m.tubo('cromo', [-0.068, 0, 0], [0.068, 0, 0], RAIO_BARRA, { pega: true, lados: 18 });
  for (const s of [-1, 1]) {
    m.torno('ferro', [s * 0.066, 0, 0], [s, 0, 0], [[0.0145, 0], [r * 0.82, 0], [r, 0.008], [r, e - 0.008], [r * 0.86, e], [0.0001, e]], { lados: 6 });
    m.tubo('acoClaro', [s * (0.066 + e - 0.002), 0, 0], [s * (0.066 + e + 0.0015), 0, 0], r * 0.42, { fantasma: true, lados: 28 });
  }
  pai.add(m.fechar());
  return m;
}
/** Metade do comprimento de um halter e raio da cabeça, para não encostar em nada. */
export const medidasHalter = (kg = 12): { metade: number; raio: number } => ({ metade: 0.066 + 0.03 + Math.cbrt(kg) * 0.0135, raio: 0.043 + Math.cbrt(kg) * 0.0115 });

/** Altura de todos os bancos retos, no topo da almofada. */
export const ALTURA_BANCO = 0.45;

/** Banco de supino. O atleta deita com a pelve em z = 0 e a cabeça em -Z. Ganchos em z = -0,80. */
export function bancoSupino(pai: Group): Montagem {
  const m = new Montagem('banco-supino');
  const h = ALTURA_BANCO;
  m.almofada([0, h - 0.035, -0.37], [0.29, 0.07, 1.16]);
  m.perfil('aco', [0, h - 0.11, 0.12], [0, h - 0.11, -0.93], 0.05, 0.07);
  m.perfil('aco', [0, 0.03, 0.12], [0, h - 0.08, 0.12], 0.05, 0.05);
  m.caixa('aco', [0, 0.025, 0.12], [0.4, 0.05, 0.06]);
  for (const s of [-1, 1]) {
    m.caixa('borracha', [s * 0.205, 0.024, 0.12], [0.02, 0.05, 0.064]);
    m.perfil('aco', [s * 0.52, 0, -0.84], [s * 0.52, 1.13, -0.84], 0.055, 0.075);
    m.caixa('aco', [s * 0.52, 0.025, -0.78], [0.07, 0.05, 0.62]);
    // Gancho em J, com proteção clara.
    m.caixa('acoClaro', [s * 0.52, 1.005, -0.785], [0.05, 0.018, 0.075]);
    m.caixa('acoClaro', [s * 0.52, 1.035, -0.752], [0.05, 0.06, 0.012]);
    m.caixa('acoClaro', [s * 0.52, 0.86, -0.785], [0.05, 0.018, 0.075]);
    m.caixa('acoClaro', [s * 0.52, 0.89, -0.752], [0.05, 0.06, 0.012]);
  }
  m.perfil('aco', [-0.52, h - 0.13, -0.86], [0.52, h - 0.13, -0.86], 0.06, 0.06);
  m.perfil('aco', [-0.52, 0.03, -1.05], [0.52, 0.03, -1.05], 0.05, 0.05);
  pai.add(m.fechar());
  return m;
}

export interface BancoAjustavel {
  peca: Montagem;
  /** Leva um ponto do banco para o espaço: s = distância da dobradiça subindo pelo encosto, d = altura acima da almofada. */
  noEncosto(s: number, d?: number): V3;
  /** Graus do encosto em relação ao chão. */
  encosto: number;
}

/**
 * Banco ajustável. Dobradiça em z = 0, assento para +Z, encosto para -Z subindo `encosto` graus.
 * Topo da almofada na dobradiça a 0,45 m do chão.
 */
export function bancoAjustavel(pai: Group, o: { encosto?: number; assento?: number; pos?: V3; vira?: number } = {}): BancoAjustavel {
  const m = new Montagem('banco-ajustavel');
  const h = ALTURA_BANCO;
  const RAD = Math.PI / 180;
  const a = (o.encosto ?? 0) * RAD;
  const b = (o.assento ?? 0) * RAD;
  const e = 0.066;
  const L = 0.82;
  const Ls = 0.33;
  const folga = 0.012;
  const enc = (s: number, d: number): V3 => [0, h + Math.sin(a) * s + Math.cos(a) * d, -Math.cos(a) * s + Math.sin(a) * d];
  const ass = (s: number, d: number): V3 => [0, h + Math.sin(b) * s + Math.cos(b) * d, Math.cos(b) * s - Math.sin(b) * d];
  m.almofada(enc(folga + L / 2, -e / 2), [0.29, e, L], { gira: [a / RAD, 0, 0] });
  m.almofada(ass(folga + Ls / 2, -e / 2), [0.29, e, Ls], { gira: [-b / RAD, 0, 0] });
  // Trilho com furos de regulagem e pé.
  m.perfil('aco', [0, 0.16, 0.36], [0, 0.1, -0.78], 0.06, 0.07);
  m.perfil('aco', [0, 0.14, 0.13], [0, h - 0.09, 0.13], 0.06, 0.05);
  m.perfil('aco', [0, h - 0.095, 0.3], [0, h - 0.095, -0.05], 0.05, 0.04);
  m.caixa('aco', [0, 0.03, 0.4], [0.42, 0.055, 0.06]);
  m.perfil('aco', [0, 0.03, 0.4], [0, 0.17, 0.35], 0.06, 0.06);
  m.caixa('aco', [0, 0.03, -0.8], [0.5, 0.055, 0.06]);
  m.perfil('aco', [0, 0.03, -0.8], [0, 0.12, -0.75], 0.06, 0.06);
  for (const s of [-1, 1]) {
    m.torno('borracha', [s * 0.28, 0.045, -0.8], [1, 0, 0], [[0.008, -0.014], [0.045, -0.014], [0.045, 0.014], [0.008, 0.014]], { lados: 24 });
    m.caixa('borracha', [s * 0.215, 0.03, 0.4], [0.016, 0.058, 0.064]);
  }
  // Escora do encosto: muda de furo conforme a inclinação.
  const apoio = enc(0.46, -e - 0.03);
  const furo = lerp(-0.62, -0.18, Math.min(1, (o.encosto ?? 0) / 85));
  m.perfil('acoClaro', [0, 0.13 + (furo + 0.78) * 0.05, furo], apoio, 0.035, 0.045);
  m.tubo('detalhe', [0.03, 0.14 + (furo + 0.78) * 0.05, furo], [0.085, 0.14 + (furo + 0.78) * 0.05, furo], 0.009);
  m.esfera('detalhe', [0.09, 0.14 + (furo + 0.78) * 0.05, furo], 0.017);
  m.fechar();
  const g = new Group();
  g.add(m);
  g.position.set(...(o.pos ?? [0, 0, 0]));
  g.rotation.y = (o.vira ?? 0) * RAD;
  pai.add(g);
  const pos = o.pos ?? [0, 0, 0];
  const [c, sn] = [Math.cos(g.rotation.y), Math.sin(g.rotation.y)];
  return {
    peca: m,
    encosto: o.encosto ?? 0,
    noEncosto: (s, d = 0) => {
      const p = enc(s, d);
      return [pos[0] + p[0] * c + p[2] * sn, pos[1] + p[1], pos[2] - p[0] * sn + p[2] * c];
    },
  };
}

/** Suporte de agachamento em frente ao atleta, com ganchos e barras de segurança. */
export function suporteAgachamento(pai: Group, o: { z?: number; gancho?: number; seguranca?: number } = {}): Montagem {
  const m = new Montagem('suporte-agachamento');
  const z = o.z ?? 0.6;
  const g = o.gancho ?? 1.4;
  const s0 = o.seguranca ?? 0.84;
  for (const s of [-1, 1]) {
    const x = s * 0.56;
    m.perfil('aco', [x, 0, z], [x, 2.12, z], 0.065, 0.065);
    m.perfil('aco', [x, 0.035, z + 0.3], [x, 0.035, z - 1.05], 0.065, 0.06);
    m.perfil('aco', [x, 0.06, z + 0.28], [x, 0.62, z + 0.02], 0.045, 0.045);
    // Furos de regulagem marcados na coluna.
    for (let y = 0.5; y < 1.95; y += 0.1) m.tubo('ferro', [x - 0.034, y, z], [x + 0.034, y, z], 0.0095, { fantasma: true });
    m.caixa('acoClaro', [x, g - 0.028, z - 0.075], [0.05, 0.018, 0.09]);
    m.caixa('acoClaro', [x, g + 0.004, z - 0.115], [0.05, 0.07, 0.012]);
    m.caixa('detalhe', [x + s * 0.045, g - 0.02, z], [0.02, 0.05, 0.03]);
    m.perfil('acoClaro', [x, s0 - 0.03, z - 0.03], [x, s0 - 0.03, z - 0.98], 0.05, 0.055);
    m.caixa('acoClaro', [x, s0 + 0.012, z - 0.97], [0.05, 0.05, 0.014]);
    m.caixa('detalhe', [x + s * 0.045, s0 - 0.03, z], [0.02, 0.05, 0.03]);
  }
  m.perfil('aco', [-0.56, 2.08, z], [0.56, 2.08, z], 0.065, 0.065);
  m.perfil('aco', [-0.56, 0.035, z + 0.28], [0.56, 0.035, z + 0.28], 0.06, 0.06);
  pai.add(m.fechar());
  return m;
}

/** Degrau de borracha: topo a `altura`, borda de trás em z = 0, corpo para +Z. */
export function degrau(pai: Group, altura = 0.14, larg = 0.7): Montagem {
  const m = new Montagem('degrau');
  m.caixa('ferro', [0, altura / 2 - 0.008, 0.17], [larg, altura - 0.016, 0.33], { canto: 0.012 });
  m.caixa('borracha', [0, altura - 0.008, 0.17], [larg + 0.01, 0.016, 0.345], { canto: 0.007 });
  for (let i = 0; i < 5; i++) m.caixa('piso', [0, altura + 0.0005, 0.03 + i * 0.03], [larg - 0.06, 0.003, 0.008], { fantasma: true });
  m.caixa('detalhe', [0, altura - 0.03, -0.0015], [larg * 0.5, 0.012, 0.004], { fantasma: true });
  pai.add(m.fechar());
  return m;
}

/** Colchonete no chão, com o centro dado. */
export function colchonete(pai: Group, centro: V3 = [0, 0, 0], comprimento = 1.8, larg = 0.62): Montagem {
  const m = new Montagem('colchonete');
  m.caixa('estofado', [centro[0], 0.011, centro[2]], [larg, 0.022, comprimento], { canto: 0.01, macio: true });
  for (const s of [-1, 1]) m.caixa('detalhe', [centro[0] + s * (larg / 2 - 0.03), 0.0222, centro[2]], [0.006, 0.001, comprimento - 0.08], { fantasma: true, canto: 0.0004 });
  pai.add(m.fechar());
  return m;
}
/** Topo do colchonete. */
export const TOPO_COLCHONETE = 0.022;

/** Barra fixa: pórtico com a barra a `altura`. */
export function barraFixa(pai: Group, altura = 2.3): Montagem {
  const m = new Montagem('barra-fixa');
  const x = 0.72;
  for (const s of [-1, 1]) {
    m.perfil('aco', [s * x, 0, 0.42], [s * x, altura + 0.06, 0.42], 0.07, 0.07);
    m.perfil('aco', [s * x, 0.035, 0.75], [s * x, 0.035, -0.35], 0.07, 0.06);
    m.perfil('aco', [s * x, altura + 0.03, 0.45], [s * x, altura + 0.03, -0.03], 0.05, 0.05);
    m.perfil('aco', [s * x, altura - 0.3, 0.42], [s * x, altura + 0.01, 0.12], 0.04, 0.04);
    // Pontas inclinadas para baixo, como nas barras de academia.
    m.tubo('cromo', [s * 0.5, altura, 0], [s * x, altura, 0], RAIO_BARRA + 0.001, { pega: true });
  }
  m.tubo('cromo', [-0.5, altura, 0], [0.5, altura, 0], RAIO_BARRA + 0.001, { pega: true, lados: 20 });
  m.perfil('aco', [-x, altura + 0.03, 0.42], [x, altura + 0.03, 0.42], 0.06, 0.06);
  m.perfil('aco', [-x, 0.035, 0.72], [x, 0.035, 0.72], 0.06, 0.06);
  pai.add(m.fechar());
  return m;
}
