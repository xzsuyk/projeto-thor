/**
 * Pose do atleta: a definição do exercício diz onde ficam pelve, coluna, mãos e pés;
 * aqui a cinemática inversa resolve cotovelos, joelhos, ombros e punhos e devolve a rotação de cada osso.
 * Unidades: metros e graus. Y para cima, frente do atleta = +Z, esquerda dele = +X.
 */
import { Matrix4, Quaternion, Vector3 } from 'three';
import { COMPRIMENTO, INDICE_OSSO, JUNTA, MAO, MEMBRO, OSSOS, PE, espelhar, type Lado, type OssoLateral, type V3 } from './esqueleto.ts';

export interface PoseTronco {
  /** Centro da pelve no espaço (em pé: [0, 0.979, 0]). */
  pos: V3;
  /** Inclinação para a frente. 90 = de bruços, -90 = de costas com a cabeça para -Z. */
  inclina?: number;
  /** Giro em volta do eixo vertical, positivo para a esquerda do atleta. */
  vira?: number;
  /** Queda para o lado, positiva para a direita do atleta. */
  tomba?: number;
  /** Curvatura somada da coluna inteira: flexão para a frente, inclinação lateral e torção. */
  coluna?: { flex?: number; lado?: number; torce?: number };
  /** Flexão extra só no alto das costas (positiva fecha o peito, negativa abre). */
  peito?: number;
}

export interface PoseCabeca {
  /** Direção do olhar no espaço. Se faltar, a cabeça segue o peito com os ajustes abaixo. */
  olhar?: V3;
  flex?: number;
  giro?: number;
}

export interface PoseMao {
  /** Mão fechada: centro da barra dentro da mão. Mão aberta: centro da palma encostado na superfície. */
  ponto: V3;
  /** Mão fechada: eixo da barra, do dedo mínimo para o polegar. Mão aberta: para onde o polegar aponta. */
  eixo: V3;
  /** Para onde o cotovelo aponta, visto da linha ombro-mão. */
  cotovelo: V3;
  /** Extensão do punho em graus (positiva dobra a mão para trás). Só na mão fechada. */
  punho?: number;
  /** Mão aberta: direção dos dedos. Presente = mão aberta. */
  dedos?: V3;
}

export interface PosePe {
  /** Ponto da sola logo abaixo do tornozelo. */
  ponto: V3;
  /** Para onde a ponta do pé aponta. Padrão: frente, com 17 graus de abertura. */
  frente?: V3;
  /** Normal da sola, do chão para o tornozelo. Padrão: para cima. */
  cima?: V3;
  /** Para onde o joelho aponta, visto da linha quadril-tornozelo. */
  joelho: V3;
  /** Dobra dos dedos do pé para cima, em graus. */
  dedos?: number;
}

export interface PoseEscapula {
  /** Graus para cima (encolher os ombros) e para a frente (abraçar). Somam ao movimento automático. */
  sobe?: number;
  avanca?: number;
}

export interface Pose {
  tronco: PoseTronco;
  cabeca?: PoseCabeca;
  maoE: PoseMao;
  maoD: PoseMao;
  peE: PosePe;
  peD: PosePe;
  escapulaE?: PoseEscapula;
  escapulaD?: PoseEscapula;
  /** Ar nos pulmões, de 0 a 1. Preenchido pelo ritmo do exercício. */
  ar?: number;
  /** Força do músculo principal, de 0 a 1. Preenchida pelo ritmo. */
  contracao?: number;
}

export interface Aviso {
  parte: string;
  texto: string;
  /** Tamanho do problema na unidade do texto (metros ou graus). */
  valor: number;
}

const RAD = Math.PI / 180;
const vec = (v: V3): Vector3 => new Vector3(v[0], v[1], v[2]);
const X = new Vector3(1, 0, 0);
const Y = new Vector3(0, 1, 0);
const Z = new Vector3(0, 0, 1);

/** Referencial ortonormal: Y = principal, X = parte de `apoio` perpendicular a ele. */
function referencial(principal: Vector3, apoio: Vector3): Quaternion {
  const y = principal.clone().normalize();
  const x = apoio.clone().addScaledVector(y, -apoio.dot(y));
  if (x.lengthSq() < 1e-10) x.copy(Math.abs(y.y) < 0.9 ? Y : X).addScaledVector(y, -(Math.abs(y.y) < 0.9 ? y.y : y.x));
  x.normalize();
  const z = new Vector3().crossVectors(x, y);
  return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(x, y, z));
}

const repouso = (lado: Lado) => {
  const e = (v: V3) => vec(espelhar(v, lado));
  const inv = (a: V3, b: V3) => referencial(e(a), e(b)).invert();
  return {
    braco: { eixo: e(MEMBRO.braco.eixo), inv: inv(MEMBRO.braco.eixo, MEMBRO.braco.dobra) },
    antebraco: { eixo: e(MEMBRO.antebraco.eixo), inv: inv(MEMBRO.antebraco.eixo, MEMBRO.antebraco.dobra) },
    coxa: { eixo: e(MEMBRO.coxa.eixo), inv: inv(MEMBRO.coxa.eixo, MEMBRO.coxa.dobra) },
    canela: { eixo: e(MEMBRO.canela.eixo), inv: inv(MEMBRO.canela.eixo, MEMBRO.canela.dobra) },
    mao: inv(MAO.dedos, MAO.polegar),
    pe: referencial(e(PE.frente), Y).invert(),
    peFrente: e(PE.frente),
    clavicula: e(JUNTA.clavicula),
    ombro: e(JUNTA.ombro),
    coxaPivo: e(JUNTA.coxa),
  };
};
const REPOUSO = { E: repouso('E'), D: repouso('D') };

/** Separa a rotação r em giro em volta do eixo (torção) e o resto. */
function torcao(r: Quaternion, eixo: Vector3): Quaternion {
  const d = r.x * eixo.x + r.y * eixo.y + r.z * eixo.z;
  const t = new Quaternion(eixo.x * d, eixo.y * d, eixo.z * d, r.w);
  if (t.lengthSq() < 1e-9) return new Quaternion();
  t.normalize();
  if (t.w < 0) t.set(-t.x, -t.y, -t.z, -t.w);
  return t;
}
const parte = (q: Quaternion, t: number): Quaternion => new Quaternion().slerp(q, t);
const graus = (q: Quaternion): number => (2 * Math.acos(Math.min(1, Math.abs(q.w)))) / RAD;
/** Ângulo com sinal da torção em volta do eixo. */
const anguloTorcao = (t: Quaternion, eixo: Vector3): number => (2 * Math.atan2(t.x * eixo.x + t.y * eixo.y + t.z * eixo.z, t.w)) / RAD;

export interface OssoResolvido {
  pos: Vector3;
  rot: Quaternion;
}

export interface EsqueletoResolvido {
  ossos: OssoResolvido[];
  avisos: Aviso[];
  /** Pontos úteis para prender equipamentos e conferir: ombros, cotovelos, punhos, quadris, joelhos, tornozelos. */
  pontos: Record<`${'ombro' | 'cotovelo' | 'punho' | 'coxa' | 'joelho' | 'tornozelo'}${Lado}`, Vector3>;
  /** Ângulos internos das articulações em graus (180 = esticado). */
  angulos: Record<`${'cotovelo' | 'joelho' | 'quadril' | 'ombro'}${Lado}`, number>;
}

interface Membro {
  meio: Vector3;
  fim: Vector3;
  alto: Quaternion;
  baixo: Quaternion;
  angulo: number;
  falta: number;
}

/** Dois ossos até um alvo, com o meio puxado para `polo`. */
function doisOssos(origem: Vector3, alvo: Vector3, a: number, b: number, polo: Vector3, invA: Quaternion, invB: Quaternion): Membro {
  const d = alvo.clone().sub(origem);
  const real = d.length();
  const maximo = (a + b) * 0.9985;
  const L = Math.min(Math.max(real, Math.abs(a - b) + 0.03), maximo);
  const dir = d.divideScalar(real || 1);
  const n = polo.clone().addScaledVector(dir, -polo.dot(dir));
  if (n.lengthSq() < 1e-8) n.copy(Math.abs(dir.y) < 0.9 ? Y : Z).addScaledVector(dir, -(Math.abs(dir.y) < 0.9 ? dir.y : dir.z));
  n.normalize();
  const c = (a * a + L * L - b * b) / (2 * a * L);
  const s = Math.sqrt(Math.max(0, 1 - c * c));
  const meio = origem.clone().addScaledVector(dir, a * c).addScaledVector(n, a * s);
  const fim = origem.clone().addScaledVector(dir, L);
  const dobra = n.clone().negate();
  const da = meio.clone().sub(origem).normalize();
  const db = fim.clone().sub(meio).normalize();
  return {
    meio,
    fim,
    alto: referencial(da, dobra).multiply(invA),
    baixo: referencial(db, dobra).multiply(invB),
    angulo: 180 - Math.acos(Math.min(1, Math.max(-1, da.dot(db)))) / RAD,
    falta: real - maximo,
  };
}

const giro = (eixo: Vector3, g: number): Quaternion => new Quaternion().setFromAxisAngle(eixo, g * RAD);

/** Só o tronco: pelve e as três partes da coluna. Não depende das mãos nem dos pés. */
export function resolverTronco(t: PoseTronco): Record<'quadril' | 'lombar' | 'torax' | 'peito', OssoResolvido> {
  const c = { flex: 0, lado: 0, torce: 0, ...t.coluna };
  let pos = vec(t.pos);
  let rot = giro(Y, t.vira ?? 0).multiply(giro(X, t.inclina ?? 0)).multiply(giro(Z, -(t.tomba ?? 0)));
  let anterior: V3 = JUNTA.quadril;
  const quadril = { pos, rot };
  const subir = (nome: 'lombar' | 'torax' | 'peito', f: number, l: number, g: number, extra = 0): OssoResolvido => {
    pos = pos.clone().add(vec(JUNTA[nome]).sub(vec(anterior)).applyQuaternion(rot));
    rot = rot.clone().multiply(giro(X, c.flex * f + extra)).multiply(giro(Z, -c.lado * l)).multiply(giro(Y, c.torce * g));
    anterior = JUNTA[nome];
    return { pos, rot };
  };
  const lombar = subir('lombar', 0.38, 0.36, 0.15);
  const torax = subir('torax', 0.36, 0.36, 0.45);
  const peito = subir('peito', 0.26, 0.28, 0.4, t.peito ?? 0);
  return { quadril, lombar, torax, peito };
}

/** Onde fica, no espaço, um ponto do tronco dado na pose em pé (JUNTA). Ex.: a barra apoiada nas costas. */
export function noTronco(t: PoseTronco, osso: 'quadril' | 'lombar' | 'torax' | 'peito', p: V3): V3 {
  const o = resolverTronco(t)[osso];
  const v = vec(p).sub(vec(JUNTA[osso])).applyQuaternion(o.rot).add(o.pos);
  return [v.x, v.y, v.z];
}

/** Direção do tronco no espaço: gira um vetor da pose em pé junto com o osso. */
export function direcaoTronco(t: PoseTronco, osso: 'quadril' | 'lombar' | 'torax' | 'peito', d: V3): V3 {
  const v = vec(d).applyQuaternion(resolverTronco(t)[osso].rot);
  return [v.x, v.y, v.z];
}

export function resolver(p: Pose): EsqueletoResolvido {
  const ossos: OssoResolvido[] = OSSOS.map(() => ({ pos: new Vector3(), rot: new Quaternion() }));
  const avisos: Aviso[] = [];
  const pontos = {} as EsqueletoResolvido['pontos'];
  const angulos = {} as EsqueletoResolvido['angulos'];
  const por = (nome: (typeof OSSOS)[number], pos: Vector3, rot: Quaternion) => {
    ossos[INDICE_OSSO[nome]] = { pos: pos.clone(), rot: rot.clone() };
  };

  /* tronco */
  const tr = resolverTronco(p.tronco);
  for (const n of ['quadril', 'lombar', 'torax', 'peito'] as const) por(n, tr[n].pos, tr[n].rot);
  const { pos: pPelve, rot: qPelve } = tr.quadril;
  const { pos: pPeito, rot: qPeito } = tr.peito;

  /* cabeça */
  const cab = p.cabeca ?? {};
  const pPescoco = pPeito.clone().add(vec(JUNTA.pescoco).sub(vec(JUNTA.peito)).applyQuaternion(qPeito));
  let qCabeca: Quaternion;
  if (cab.olhar) {
    const cimaTronco = Y.clone().applyQuaternion(qPeito);
    const olhar = vec(cab.olhar).normalize();
    // Mantém o topo da cabeça o mais perto possível do eixo do tronco.
    const x = new Vector3().crossVectors(cimaTronco, olhar);
    if (x.lengthSq() < 1e-6) x.copy(X).applyQuaternion(qPeito);
    x.normalize();
    qCabeca = new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(x, new Vector3().crossVectors(olhar, x), olhar));
  } else qCabeca = qPeito.clone().multiply(giro(Y, cab.giro ?? 0)).multiply(giro(X, cab.flex ?? 0));
  const qPescoco = qPeito.clone().slerp(qCabeca, 0.5);
  por('pescoco', pPescoco, qPescoco);
  por('cabeca', pPescoco.clone().add(vec(JUNTA.cabeca).sub(vec(JUNTA.pescoco)).applyQuaternion(qPescoco)), qCabeca);
  const dobraPescoco = graus(qPeito.clone().invert().multiply(qCabeca));
  if (dobraPescoco > 62) avisos.push({ parte: 'pescoço', texto: 'giro do pescoço em graus (limite 62)', valor: dobraPescoco });

  for (const lado of ['E', 'D'] as Lado[]) {
    const s = lado === 'E' ? 1 : -1;
    const R = REPOUSO[lado];
    const osso = (n: OssoLateral, q: Vector3, r: Quaternion) => por(`${n}${lado}`, q, r);

    /* ombro */
    const mao = lado === 'E' ? p.maoE : p.maoD;
    const esc = (lado === 'E' ? p.escapulaE : p.escapulaD) ?? {};
    const pClav = pPeito.clone().add(R.clavicula.clone().sub(vec(JUNTA.peito)).applyQuaternion(qPeito));
    const ombroNeutro = pClav.clone().add(R.ombro.clone().sub(R.clavicula).applyQuaternion(qPeito));
    const alvo = vec(mao.ponto);
    // Ritmo do ombro: passando de 35 graus de elevação, a escápula ajuda.
    const baixo = new Vector3(0, -1, 0).applyQuaternion(qPeito);
    const frenteT = new Vector3(0, 0, 1).applyQuaternion(qPeito);
    const polo = vec(mao.cotovelo).normalize();
    let sobe = 0;
    let avanca = 0;
    let pOmbro = ombroNeutro;
    let qClav = qPeito;
    let braco!: Membro;
    let qMao!: Quaternion;
    let punho!: Vector3;
    const eixo = vec(mao.eixo).normalize();
    const resolverMao = (antebraco: Vector3): void => {
      let dedos: Vector3;
      if (mao.dedos) dedos = vec(mao.dedos);
      else {
        dedos = antebraco.clone().addScaledVector(eixo, -antebraco.dot(eixo));
        if (dedos.lengthSq() < 1e-6) dedos.copy(baixo);
        dedos.normalize();
        const palma = new Vector3().crossVectors(dedos, eixo).multiplyScalar(s);
        const e = (mao.punho ?? 0) * RAD;
        dedos.multiplyScalar(Math.cos(e)).addScaledVector(palma, -Math.sin(e));
      }
      dedos.normalize();
      const polegar = eixo.clone().addScaledVector(dedos, -eixo.dot(dedos)).normalize();
      const palma = new Vector3().crossVectors(dedos, polegar).multiplyScalar(s);
      qMao = referencial(dedos, polegar).multiply(R.mao);
      const [d, q] = mao.dedos ? [0.075, 0.021] : [MAO.pegada.dedos, MAO.pegada.palma];
      punho = alvo.clone().addScaledVector(dedos, -d).addScaledVector(palma, -q);
    };
    resolverMao(alvo.clone().sub(ombroNeutro).normalize());
    for (let volta = 0; volta < 7; volta++) {
      qClav = qPeito
        .clone()
        .multiply(giro(Y, -s * (avanca + (esc.avanca ?? 0))))
        .multiply(giro(Z, s * (sobe + (esc.sobe ?? 0))));
      pOmbro = pClav.clone().add(R.ombro.clone().sub(R.clavicula).applyQuaternion(qClav));
      braco = doisOssos(pOmbro, punho, COMPRIMENTO.braco, COMPRIMENTO.antebraco, polo, R.braco.inv, R.antebraco.inv);
      const dirBraco = braco.meio.clone().sub(pOmbro).normalize();
      const elev = Math.acos(Math.min(1, Math.max(-1, dirBraco.dot(baixo)))) / RAD;
      sobe = 0.24 * Math.max(0, elev - 35);
      avanca = 9 * Math.max(-0.7, dirBraco.dot(frenteT));
      resolverMao(braco.fim.clone().sub(braco.meio).normalize());
    }
    osso('clavicula', pClav, qClav);
    const rel = qClav.clone().invert().multiply(braco.alto);
    const tor = torcao(rel, R.braco.eixo);
    const semGiro = qClav.clone().multiply(rel.clone().multiply(tor.clone().invert()));
    osso('ombroMeio', pOmbro, qClav.clone().slerp(semGiro, 0.5));
    osso('bracoA', pOmbro, semGiro.clone().multiply(parte(tor, 0.12)));
    osso('bracoM', pOmbro, semGiro.clone().multiply(parte(tor, 0.55)));
    osso('bracoB', pOmbro, braco.alto);
    osso('cotoveloMeio', braco.meio, braco.alto.clone().slerp(braco.baixo, 0.5));
    const relMao = braco.baixo.clone().invert().multiply(qMao);
    const torMao = torcao(relMao, R.antebraco.eixo);
    osso('antebracoA', braco.meio, braco.baixo.clone().multiply(parte(torMao, 0.08)));
    osso('antebracoM', braco.meio, braco.baixo.clone().multiply(parte(torMao, 0.52)));
    osso('antebracoB', braco.meio, braco.baixo.clone().multiply(torMao));
    osso('mao', braco.fim, qMao);
    const dobraPunho = graus(torMao.clone().invert().multiply(relMao));
    const nomeLado = lado === 'E' ? 'esquerdo' : 'direito';
    if (braco.falta > 0.004) avisos.push({ parte: `braço ${nomeLado}`, texto: 'a mão não alcança o alvo, em metros', valor: braco.falta });
    // Mão aberta apoiada (no banco, no chão) dobra bem mais que mão fechada no cabo.
    const limitePunho = mao.dedos ? 82 : 48;
    if (dobraPunho > limitePunho) avisos.push({ parte: `punho ${nomeLado}`, texto: `dobra do punho em graus (limite ${limitePunho})`, valor: dobraPunho });
    const giroMao = anguloTorcao(torMao, R.antebraco.eixo) * s;
    if (Math.abs(giroMao) > 105) avisos.push({ parte: `antebraço ${nomeLado}`, texto: 'giro do antebraço em graus (limite 105)', valor: giroMao });
    pontos[`ombro${lado}`] = pOmbro;
    pontos[`cotovelo${lado}`] = braco.meio;
    pontos[`punho${lado}`] = braco.fim;
    angulos[`cotovelo${lado}`] = braco.angulo;
    angulos[`ombro${lado}`] = Math.acos(Math.min(1, Math.max(-1, braco.meio.clone().sub(pOmbro).normalize().dot(baixo)))) / RAD;

    /* perna */
    const pe = lado === 'E' ? p.peE : p.peD;
    const pCoxa = pPelve.clone().add(R.coxaPivo.clone().sub(vec(JUNTA.quadril)).applyQuaternion(qPelve));
    const cima = vec(pe.cima ?? [0, 1, 0]).normalize();
    const frente = pe.frente ? vec(pe.frente) : R.peFrente.clone();
    frente.addScaledVector(cima, -frente.dot(cima)).normalize();
    const qPe = referencial(frente, cima).multiply(R.pe);
    const tornozelo = vec(pe.ponto).addScaledVector(cima, PE.alturaTornozelo);
    const perna = doisOssos(pCoxa, tornozelo, COMPRIMENTO.coxa, COMPRIMENTO.canela, vec(pe.joelho).normalize(), R.coxa.inv, R.canela.inv);
    const relC = qPelve.clone().invert().multiply(perna.alto);
    const torC = torcao(relC, R.coxa.eixo);
    const coxaSemGiro = qPelve.clone().multiply(relC.clone().multiply(torC.clone().invert()));
    osso('quadrilMeio', pCoxa, qPelve.clone().slerp(coxaSemGiro, 0.5));
    osso('coxaA', pCoxa, coxaSemGiro.clone().multiply(parte(torC, 0.3)));
    osso('coxaB', pCoxa, perna.alto);
    osso('joelhoMeio', perna.meio, perna.alto.clone().slerp(perna.baixo, 0.5));
    osso('canela', perna.meio, perna.baixo);
    osso('pe', perna.fim, qPe);
    const bola = perna.fim.clone().addScaledVector(cima, PE.alturaBola - PE.alturaTornozelo).addScaledVector(frente, PE.bola);
    const ladoPe = new Vector3().crossVectors(cima, frente).normalize();
    osso('dedos', bola, new Quaternion().setFromAxisAngle(ladoPe, -(pe.dedos ?? 0) * RAD).multiply(qPe));
    if (perna.falta > 0.004) avisos.push({ parte: `perna ${nomeLado}`, texto: 'o pé não alcança o alvo, em metros', valor: perna.falta });
    const canelaDir = perna.fim.clone().sub(perna.meio).normalize();
    const flexTornozelo = 90 - Math.acos(Math.min(1, Math.max(-1, -canelaDir.dot(frente)))) / RAD;
    if (flexTornozelo < -58 || flexTornozelo > 42) avisos.push({ parte: `tornozelo ${nomeLado}`, texto: 'dobra do tornozelo em graus (de -58 com o pé esticado a 42 com a ponta para cima)', valor: flexTornozelo });
    pontos[`coxa${lado}`] = pCoxa;
    pontos[`joelho${lado}`] = perna.meio;
    pontos[`tornozelo${lado}`] = perna.fim;
    angulos[`joelho${lado}`] = perna.angulo;
    const eixoTronco = Y.clone().applyQuaternion(qPelve);
    angulos[`quadril${lado}`] = Math.acos(Math.min(1, Math.max(-1, perna.meio.clone().sub(pCoxa).normalize().dot(eixoTronco)))) / RAD;
  }
  return { ossos, avisos, pontos, angulos };
}

/** Leva um ponto da pose de repouso para onde o osso está. Serve para prender coisas ao corpo. */
export function noOsso(r: EsqueletoResolvido, osso: (typeof OSSOS)[number], repousoP: V3, pivo: V3): Vector3 {
  const o = r.ossos[INDICE_OSSO[osso]];
  return vec(repousoP).sub(vec(pivo)).applyQuaternion(o.rot).add(o.pos);
}
