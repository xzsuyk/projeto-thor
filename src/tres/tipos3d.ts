/** O que cada exercício em 3D precisa dizer. O visualizador e a conferência usam o mesmo contrato. */
import type { Group } from 'three';
import type { ExercicioId } from '../dominio/ids.ts';
import type { V3 } from './esqueleto.ts';
import type { EsqueletoResolvido, Pose, PoseCabeca, PoseEscapula, PoseMao, PosePe, PoseTronco } from './pose.ts';
import type { Fase, Instantaneo } from './ritmo.ts';

export interface Camera3D {
  /** Graus em volta do atleta: 0 = de frente (+Z), 90 = lado esquerdo dele (+X), 180 = costas. */
  azimute: number;
  /** Graus acima do horizonte. */
  elevacao: number;
  /** Quantos metros de altura cabem na tela. */
  altura: number;
  /** Ponto no centro da tela. */
  alvo: V3;
}

export interface Cena3D {
  /** Equipamento inteiro. */
  grupo: Group;
  /** Move o equipamento para o avanço u e devolve a pose do atleta. */
  quadro(u: number, i: Instantaneo): Pose;
  /** Peças que seguem o corpo depois da pose pronta (cabo na tornozeleira, por exemplo). */
  depois?(r: EsqueletoResolvido, u: number): void;
}

export interface Exercicio3D {
  id: ExercicioId;
  camera: Camera3D;
  fases: Fase[];
  criar(): Cena3D;
}

const vira = (v: V3): V3 => [-v[0], v[1], v[2]];
export const espelharMao = (m: PoseMao): PoseMao => ({ ...m, ponto: vira(m.ponto), eixo: vira(m.eixo), cotovelo: vira(m.cotovelo), dedos: m.dedos && vira(m.dedos) });
export const espelharPe = (p: PosePe): PosePe => ({ ...p, ponto: vira(p.ponto), frente: p.frente && vira(p.frente), cima: p.cima && vira(p.cima), joelho: vira(p.joelho) });

/** Pose igual dos dois lados: informe só o lado esquerdo (x positivo). */
export const simetrica = (o: { tronco: PoseTronco; cabeca?: PoseCabeca; mao: PoseMao; pe: PosePe; escapula?: PoseEscapula }): Pose => ({
  tronco: o.tronco,
  cabeca: o.cabeca,
  maoE: o.mao,
  maoD: espelharMao(o.mao),
  peE: o.pe,
  peD: espelharPe(o.pe),
  escapulaE: o.escapula,
  escapulaD: o.escapula,
});
