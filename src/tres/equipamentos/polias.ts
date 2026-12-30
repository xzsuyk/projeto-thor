/** Cabos: puxador alto, remada baixa, coluna de polia ajustável e os acessórios que se prendem no gancho. */
import { Group, Vector3 } from 'three';
import type { V3 } from '../esqueleto.ts';
import { Cabo, Montagem, Pilha, distancia, soma, tinta, vec } from '../kit.ts';
import { RAIO_BARRA } from './livres.ts';
import { Mesh, SphereGeometry } from 'three';

const RAD = Math.PI / 180;

export interface SaidaCabo {
  /** Onde o cabo sai da última roldana, no espaço. */
  saida: V3;
  /** Estica o cabo até o ponto dado e sobe as placas na mesma medida. A primeira chamada define as placas paradas. */
  puxar(ponta: V3): void;
}

/** Liga placas, roldanas e ponta livre. `fixos` são os pontos por onde o cabo passa, da pilha até a saída. */
function ligar(pai: Group, pilha: Pilha, fixos: V3[], razao: number): SaidaCabo {
  const cabo = new Cabo(fixos.length + 2);
  pai.add(cabo);
  let parado: number | undefined;
  const saida = fixos[fixos.length - 1];
  return {
    saida,
    puxar(ponta) {
      const L = distancia(saida, ponta);
      parado ??= L;
      pilha.subir((L - parado) / razao);
      cabo.passar([pilha.ponta, ...fixos, ponta]);
    },
  };
}

/* ------------------------------------------------------------------ *
 * Máquinas
 * ------------------------------------------------------------------ */

export interface ColunaPolia extends SaidaCabo {
  grupo: Group;
}

/**
 * Coluna de polia ajustável. A coluna fica em `pos`, virada `vira` graus (0 = o cabo sai para +Z).
 * `altura` é a altura da roldana móvel.
 */
export function polia(pai: Group, o: { pos?: V3; vira?: number; altura?: number; usadas?: number } = {}): ColunaPolia {
  const pos = o.pos ?? [0, 0, 0];
  const y = o.altura ?? 2;
  const g = new Group();
  g.position.set(...pos);
  g.rotation.y = (o.vira ?? 0) * RAD;
  const m = new Montagem('polia-ajustavel');
  const topo = 2.24;
  // Coluna com dois trilhos por onde corre o carrinho, e a torre de placas atrás.
  for (const s of [-1, 1]) {
    m.tubo('cromo', [s * 0.075, 0.09, 0], [s * 0.075, topo - 0.05, 0], 0.019, { lados: 20 });
    m.perfil('aco', [s * 0.19, 0.03, -0.32], [s * 0.19, topo, -0.32], 0.05, 0.07);
  }
  m.caixa('aco', [0, 0.045, -0.12], [0.5, 0.09, 0.62], { canto: 0.012 });
  m.caixa('aco', [0, topo, -0.17], [0.46, 0.09, 0.5], { canto: 0.012 });
  m.caixa('ferro', [0, 1.02, -0.405], [0.38, 1.85, 0.01]);
  // Furos do trilho.
  for (let k = 0; k < 17; k++) m.tubo('aco', [-0.076, 0.25 + k * 0.115, 0.0195], [-0.076, 0.25 + k * 0.115, 0.0205], 0.0055, { fantasma: true });
  // Carrinho.
  m.caixa('acoClaro', [0, y, 0.005], [0.21, 0.13, 0.05]);
  m.tubo('detalhe', [0.1, y, 0.03], [0.1, y, 0.075], 0.008);
  m.esfera('detalhe', [0.1, y, 0.085], 0.018);
  for (const s of [-1, 1]) m.caixa('acoClaro', [s * 0.022, y, 0.065], [0.007, 0.09, 0.09]);
  m.polia([0, y, 0.085], [1, 0, 0], 0.045);
  m.polia([0, topo + 0.0, -0.19], [1, 0, 0], 0.05);
  m.polia([0, topo + 0.0, -0.04], [1, 0, 0], 0.05);
  g.add(m.fechar());
  const pilha = new Pilha({ base: [0, 0.06, -0.24], placas: 16, usadas: o.usadas ?? 5, altura: topo - 0.05 });
  g.add(pilha);
  pai.add(g);
  g.updateMatrixWorld(true);
  const w = (p: V3): V3 => {
    const [c, s] = [Math.cos(g.rotation.y), Math.sin(g.rotation.y)];
    return [pos[0] + p[0] * c + p[2] * s, pos[1] + p[1], pos[2] - p[0] * s + p[2] * c];
  };
  const inverso = (p: V3): V3 => {
    const v = vec(p).sub(new Vector3(...pos)).applyAxisAngle(new Vector3(0, 1, 0), -g.rotation.y);
    return [v.x, v.y, v.z];
  };
  // O cabo é desenhado no espaço da coluna.
  const interno = ligar(g, pilha, [[0, topo + 0.05, -0.19], [0, topo + 0.05, -0.04], [0, y + 0.03, 0.045], [0, y, 0.13]], 2);
  return { grupo: g, saida: w(interno.saida), puxar: (p) => interno.puxar(inverso(p)) };
}

/** Puxador alto: assento, rolos das coxas e torre à frente (+Z). Assento centrado em z = 0. */
export function puxadorAlto(pai: Group, o: { assento?: number; rolos?: V3; saida?: V3; usadas?: number } = {}): SaidaCabo & { peca: Montagem } {
  const m = new Montagem('puxador-alto');
  const h = o.assento ?? 0.46;
  const rolo = o.rolos ?? [0, h + 0.2, 0.3];
  const saida = o.saida ?? [0, 2.16, 0.1];
  const zt = 0.92;
  const topo = 2.3;
  m.almofada([0, h - 0.035, 0.02], [0.36, 0.07, 0.36]);
  m.perfil('aco', [0, 0.05, 0.02], [0, h - 0.07, 0.02], 0.07, 0.07);
  m.perfil('aco', [0, 0.035, -0.2], [0, 0.035, zt + 0.3], 0.08, 0.07);
  m.caixa('aco', [0, 0.03, -0.2], [0.5, 0.06, 0.07]);
  m.caixa('aco', [0, 0.03, zt + 0.3], [0.6, 0.06, 0.07]);
  // Rolos que prendem as coxas, com a haste de regulagem.
  const rolos = new Montagem('puxador-alto-rolos', false, [], true);
  for (const s of [-1, 1]) rolos.tubo('estofado', [s * 0.035, rolo[1], rolo[2]], [s * 0.27, rolo[1], rolo[2]], 0.055, { lados: 28 });
  rolos.tubo('cromo', [-0.3, rolo[1], rolo[2]], [0.3, rolo[1], rolo[2]], 0.012);
  pai.add(rolos.fechar());
  m.perfil('acoClaro', [0, rolo[1], rolo[2]], [0, rolo[1] + 0.02, rolo[2] + 0.2], 0.035, 0.04);
  m.perfil('aco', [0, 0.06, rolo[2] + 0.22], [0, rolo[1] + 0.1, rolo[2] + 0.22], 0.06, 0.06);
  m.tubo('detalhe', [0.03, rolo[1] - 0.05, rolo[2] + 0.22], [0.075, rolo[1] - 0.05, rolo[2] + 0.22], 0.009);
  m.esfera('detalhe', [0.085, rolo[1] - 0.05, rolo[2] + 0.22], 0.018);
  // Torre e braço de cima.
  for (const s of [-1, 1]) m.perfil('aco', [s * 0.19, 0.03, zt], [s * 0.19, topo, zt], 0.05, 0.075);
  m.caixa('aco', [0, topo, zt], [0.44, 0.08, 0.12]);
  m.perfil('aco', [0, topo + 0.02, zt], [0, topo + 0.02, saida[2] - 0.12], 0.06, 0.09);
  m.polia([0, saida[1] + 0.05, saida[2] + 0.055], [1, 0, 0], 0.055);
  for (const s of [-1, 1]) m.caixa('acoClaro', [s * 0.024, saida[1] + 0.09, saida[2] + 0.055], [0.007, 0.15, 0.07]);
  m.polia([0, topo + 0.08, zt], [1, 0, 0], 0.055);
  pai.add(m.fechar());
  const pilha = new Pilha({ base: [0, 0.06, zt], placas: 17, usadas: o.usadas ?? 7, altura: topo - 0.05 });
  pai.add(pilha);
  const c = ligar(pai, pilha, [[0, topo + 0.135, zt], [0, topo + 0.1, saida[2] + 0.055], saida], 1);
  return { ...c, peca: m };
}

/** Remada baixa: banco comprido, apoio dos pés e polia na altura do abdome. Atleta em z = 0, virado para +Z. */
export function remadaBaixa(pai: Group, o: { assento?: number; pes?: { y: number; z: number; inclina: number }; saida?: V3; usadas?: number } = {}): SaidaCabo & { peca: Montagem } {
  const m = new Montagem('remada-baixa');
  const h = o.assento ?? 0.36;
  const p = o.pes ?? { y: 0.3, z: 0.86, inclina: 62 };
  const saida = o.saida ?? [0, 0.62, 1.12];
  const zt = saida[2] + 0.42;
  const topo = 1.95;
  m.almofada([0, h - 0.035, 0.02], [0.34, 0.07, 0.95]);
  m.perfil('aco', [0, h - 0.11, -0.4], [0, h - 0.11, zt - 0.05], 0.07, 0.07);
  m.perfil('aco', [0, 0.03, -0.36], [0, h - 0.1, -0.36], 0.06, 0.06);
  m.caixa('aco', [0, 0.03, -0.36], [0.46, 0.06, 0.07]);
  // Placas para os pés, inclinadas.
  const i = p.inclina;
  for (const s of [-1, 1]) {
    m.caixa('acoClaro', [s * 0.17, p.y, p.z], [0.15, 0.012, 0.32], { gira: [-i, 0, 0] });
    for (let k = -2; k <= 2; k++) {
      const c = Math.cos(i * RAD);
      const sn = Math.sin(i * RAD);
      m.caixa('borracha', [s * 0.17, p.y + sn * k * 0.055 + c * 0.0075, p.z + c * k * 0.055 - sn * 0.0075], [0.14, 0.004, 0.02], { gira: [-i, 0, 0], fantasma: true });
    }
    m.perfil('aco', [s * 0.05, h - 0.11, p.z + 0.04], [s * 0.17, p.y, p.z + 0.02], 0.045, 0.045);
  }
  for (const s of [-1, 1]) m.perfil('aco', [s * 0.19, 0.03, zt], [s * 0.19, topo, zt], 0.05, 0.075);
  m.caixa('aco', [0, topo, zt], [0.44, 0.08, 0.12]);
  m.caixa('aco', [0, 0.035, zt], [0.6, 0.07, 0.16]);
  m.perfil('aco', [0, 0.035, p.z], [0, 0.035, zt], 0.07, 0.07);
  m.perfil('aco', [0, saida[1] - 0.05, zt], [0, saida[1] - 0.05, saida[2] + 0.05], 0.05, 0.06);
  m.polia([0, saida[1], saida[2] + 0.055], [1, 0, 0], 0.055);
  m.polia([0, topo + 0.075, zt], [1, 0, 0], 0.055);
  m.polia([0, saida[1] - 0.05, zt + 0.07], [1, 0, 0], 0.05);
  pai.add(m.fechar());
  const pilha = new Pilha({ base: [0, 0.07, zt], placas: 17, usadas: o.usadas ?? 7, altura: topo - 0.05 });
  pai.add(pilha);
  const c = ligar(pai, pilha, [[0, topo + 0.13, zt], [0, topo + 0.1, zt + 0.1], [0, saida[1] - 0.05, zt + 0.12], [0, saida[1] - 0.1, zt + 0.07], [0, saida[1] - 0.055, saida[2] + 0.055], saida], 1);
  return { ...c, peca: m };
}

/* ------------------------------------------------------------------ *
 * Acessórios. Todos: .por(centro da pegada, eixo, direção do cabo)
 * ------------------------------------------------------------------ */

/** Barra larga do puxador, com as pontas inclinadas para baixo. A argola fica `ARGOLA_LARGA` acima do centro. */
export const ARGOLA_LARGA = 0.075;
/** Onde começa a dobra e quantos graus as pontas descem. */
export const DOBRA_LARGA = { x: 0.36, graus: 22 };
export function barraLarga(pai: Group): Montagem {
  const m = new Montagem('barra-larga', false);
  const { x, graus } = DOBRA_LARGA;
  const c = Math.cos(graus * RAD);
  const s = Math.sin(graus * RAD);
  m.tubo('cromo', [-x, 0, 0], [x, 0, 0], RAIO_BARRA, { pega: true, lados: 18 });
  for (const l of [-1, 1]) {
    m.esfera('cromo', [l * x, 0, 0], RAIO_BARRA);
    m.tubo('borracha', [l * x, 0, 0], [l * (x + 0.27 * c), -0.27 * s, 0], RAIO_BARRA + 0.0005, { pega: true, lados: 18 });
    m.esfera('borracha', [l * (x + 0.27 * c), -0.27 * s, 0], 0.019);
  }
  m.tubo('cromo', [0, 0, 0], [0, ARGOLA_LARGA - 0.02, 0], 0.011);
  m.argola('cromo', [0, ARGOLA_LARGA - 0.008, 0], [0, 0, 1], 0.016, 0.005);
  pai.add(m.fechar());
  return m;
}
/** Ponto na barra larga a `d` metros do centro (lado esquerdo) e o eixo da pegada, do mindinho ao polegar. */
export function pegaLarga(centro: V3, d: number): { ponto: V3; eixo: V3 } {
  const { x, graus } = DOBRA_LARGA;
  if (d <= x) return { ponto: [centro[0] + d, centro[1], centro[2]], eixo: [-1, 0, 0] };
  const c = Math.cos(graus * RAD);
  const s = Math.sin(graus * RAD);
  return { ponto: [centro[0] + x + (d - x) * c, centro[1] - (d - x) * s, centro[2]], eixo: [-c, s, 0] };
}

/** Barra reta curta da polia. */
export function barraPolia(pai: Group, comprimento = 0.6): Montagem {
  const m = new Montagem('barra-polia', false);
  const x = comprimento / 2;
  m.tubo('cromo', [-x, 0, 0], [x, 0, 0], RAIO_BARRA, { pega: true, lados: 18 });
  for (const l of [-1, 1]) m.tubo('borracha', [l * x, 0, 0], [l * (x + 0.012), 0, 0], 0.018, { pega: true });
  m.tubo('cromo', [0, 0, 0], [0, 0.055, 0], 0.011);
  m.argola('cromo', [0, 0.067, 0], [0, 0, 1], 0.016, 0.005);
  pai.add(m.fechar());
  return m;
}

/** Triângulo: duas pegadas paralelas em Z local, a `MEIO_TRIANGULO` do centro. A argola fica 0,17 m acima (+Y local). */
export const MEIO_TRIANGULO = 0.055;
export const ARGOLA_TRIANGULO = 0.17;
export function triangulo(pai: Group): Montagem {
  const m = new Montagem('triangulo', false);
  for (const s of [-1, 1]) {
    m.manopla([s * MEIO_TRIANGULO, 0, -0.062], [s * MEIO_TRIANGULO, 0, 0.062], RAIO_BARRA);
    for (const z of [-0.066, 0.066]) m.tubo('cromo', [s * MEIO_TRIANGULO, 0, z], [0, ARGOLA_TRIANGULO - 0.02, 0], 0.007, { pega: true });
  }
  m.argola('cromo', [0, ARGOLA_TRIANGULO - 0.006, 0], [1, 0, 0], 0.016, 0.005);
  pai.add(m.fechar());
  return m;
}

/** Puxador de uma mão. Cabo da pegada em X, argola 0,15 m acima (+Y local). */
export const ARGOLA_ESTRIBO = 0.15;
export function estribo(pai: Group): Montagem {
  const m = new Montagem('estribo', false);
  m.manopla([-0.058, 0, 0], [0.058, 0, 0], RAIO_BARRA);
  // As fitas descem paralelas até passar do punho e só então fecham na argola.
  for (const s of [-1, 1]) {
    m.tubo('borracha', [s * 0.065, 0, 0], [s * 0.058, 0.095, 0], 0.0055, { pega: true });
    m.esfera('borracha', [s * 0.058, 0.095, 0], 0.0055);
    m.tubo('borracha', [s * 0.058, 0.095, 0], [s * 0.01, ARGOLA_ESTRIBO - 0.016, 0], 0.0055, { pega: true });
  }
  m.argola('cromo', [0, ARGOLA_ESTRIBO - 0.006, 0], [0, 0, 1], 0.014, 0.0045);
  pai.add(m.fechar());
  return m;
}

/** Corda com duas pontas. Cada mão segura perto da bola; a corda passa da argola até as mãos. */
export class Corda extends Group {
  private readonly fio = new Cabo(4, 0.0125, 'corda');
  private readonly bolas: Mesh[];
  constructor(pai: Group) {
    super();
    this.name = 'corda';
    const g = new SphereGeometry(0.027, 18, 14);
    this.bolas = [0, 1].map(() => {
      const b = new Mesh(g, tinta('borracha', false));
      b.castShadow = true;
      return b;
    });
    this.add(this.fio, ...this.bolas);
    pai.add(this);
  }
  /** `sobra` é para onde a ponta segue depois da mão (padrão: a mesma direção). */
  passar(argola: V3, maoE: V3, maoD: V3, sobraE?: V3, sobraD?: V3): void {
    const fim = (m: V3, d?: V3): V3 => {
      const v = d ? vec(d) : vec(m).sub(vec(argola));
      v.normalize();
      return soma(m, [v.x, v.y, v.z], 0.075);
    };
    const e = fim(maoE, sobraE);
    const d = fim(maoD, sobraD);
    this.fio.passar([e, maoE, argola, maoD, d]);
    this.bolas[0].position.set(...e);
    this.bolas[1].position.set(...d);
  }
}

/** Tornozeleira: faixa em volta da canela, argola para o cabo em -Y... use .por(centro, eixo da canela). */
export function tornozeleira(pai: Group): Montagem {
  const m = new Montagem('tornozeleira', false);
  m.torno('estofado', [0, 0, 0], [1, 0, 0], [[0.046, -0.035], [0.052, -0.035], [0.052, 0.035], [0.046, 0.035]], { fantasma: true, lados: 32 });
  m.torno('detalhe', [0, 0, 0], [1, 0, 0], [[0.0525, -0.006], [0.0535, -0.006], [0.0535, 0.006], [0.0525, 0.006]], { fantasma: true, lados: 32 });
  m.argola('cromo', [0, -0.062, 0], [1, 0, 0], 0.012, 0.004);
  pai.add(m.fechar());
  return m;
}

/* ------------------------------------------------------------------ *
 * Conjuntos
 * ------------------------------------------------------------------ */

/** Crossover: duas colunas frente a frente, ligadas por uma barra em cima. `e` fica do lado esquerdo do atleta (+X). */
export function duasPolias(pai: Group, o: { x?: number; z?: number; altura: number; usadas?: number }): { e: ColunaPolia; d: ColunaPolia } {
  const [x, z] = [o.x ?? 1.25, o.z ?? 0];
  const e = polia(pai, { pos: [x, 0, z], vira: -90, altura: o.altura, usadas: o.usadas });
  const d = polia(pai, { pos: [-x, 0, z], vira: 90, altura: o.altura, usadas: o.usadas });
  const m = new Montagem('crossover-travessa');
  m.perfil('aco', [-x, 2.31, z], [x, 2.31, z], 0.06, 0.07);
  pai.add(m.fechar());
  return { e, d };
}

/** Par de pegadores verticais presos nos trilhos da coluna, para o atleta se apoiar. Devolve o meio de cada um, no espaço da coluna. */
export const PEGADOR = { x: 0.13, z: 0.1 };
export function pegadores(coluna: Group, y: number): void {
  const m = new Montagem('pegadores');
  for (const s of [-1, 1]) {
    for (const h of [-0.1, 0.1]) m.tubo('aco', [s * 0.075, y + h, 0], [s * PEGADOR.x, y + h, PEGADOR.z], 0.011);
    m.manopla([s * PEGADOR.x, y - 0.11, PEGADOR.z], [s * PEGADOR.x, y + 0.11, PEGADOR.z], RAIO_BARRA);
  }
  coluna.add(m.fechar());
}
