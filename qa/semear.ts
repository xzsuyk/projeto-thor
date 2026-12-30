/** Oito semanas de uso de mentira, só para o navegador de teste. Nunca entra no app. */
import { banco } from '../src/banco/db.ts';
import { lerPreferencias, salvarPreferencias } from '../src/banco/consultas.ts';
import { EXERCICIOS } from '../src/dados/exercicios/index.ts';
import { TREINOS } from '../src/dados/treinos.ts';
import { diaSemana, hojeISO, somarDias } from '../src/logica/datas.ts';
import { criarDia } from '../src/logica/nutricao.ts';
import type { Serie, Sessao } from '../src/dominio/tipos.ts';

const CARGA: Record<string, number> = {
  'supino-reto': 40, 'crucifixo-maquina': 25, 'remada-curvada': 40, 'puxada-aberta': 40, 'desenvolvimento-halteres': 12, 'elevacao-lateral': 6, 'rosca-direta': 20,
  agachamento: 50, stiff: 40, 'leg-press': 80, 'panturrilha-em-pe': 14, prancha: 0, 'supino-inclinado-halteres': 14, 'barra-fixa': 0, 'remada-baixa': 35,
  'crucifixo-inverso': 6, encolhimento: 40, 'triceps-corda': 15, 'rosca-martelo': 10, 'levantamento-terra': 60, bulgaro: 10, 'mesa-flexora': 25, 'abdominal-polia': 20,
};
let semente = 7;
const sorte = (): number => (semente = (semente * 16807) % 2147483647) / 2147483647;

export async function semear(): Promise<void> {
  await Promise.all(banco.tables.map((t) => t.clear()));
  const hoje = hojeISO();
  const DIAS = 56;
  await banco.config.put({ chave: 'inicio', valor: somarDias(hoje, -DIAS) });
  const prefs = await lerPreferencias();
  const sessoes: Sessao[] = [];
  const series: Serie[] = [];
  for (let d = DIAS; d >= 1; d--) {
    const data = somarDias(hoje, -d);
    const treino = TREINOS.find((t) => t.diaSemana === diaSemana(data));
    const semana = Math.floor((DIAS - d) / 7);
    if (treino && sorte() > 0.08) {
      const inicio = new Date(`${data}T18:30:00`).getTime();
      const sessao: Sessao = { id: `s${d}`, treino: treino.id, data, inicio, fim: inicio + 68 * 60000, notas: '' };
      sessoes.push(sessao);
      let t = inicio;
      for (const item of treino.itens) {
        const ex = EXERCICIOS[item.exercicio];
        const passo = ex.tipoCarga === 'barra' ? 2.5 : ex.tipoCarga === 'halter' ? 2 : 5;
        const carga = CARGA[item.exercicio] + (item.exercicio === 'barra-fixa' || item.exercicio === 'prancha' ? 0 : passo * Math.floor(semana / (ex.pesado ? 2 : 4)));
        for (let n = 1; n <= item.series; n++) {
          t += (ex.descanso.padrao + 40) * 1000;
          const { min, max } = item.faixa;
          const alto = max ?? 9;
          const reps = item.faixa.unidade === 'segundos' ? 35 + semana * 3 : Math.max(min, Math.min(alto, Math.round(min + (alto - min) * (0.35 + 0.5 * sorte() + 0.1 * (semana % 2)) - n * 0.3)));
          series.push({ id: `s${d}-${item.exercicio}-${n}`, sessao: sessao.id, data, exercicioPlano: item.exercicio, exercicio: item.exercicio, ordem: n, carga, reps, reserva: 2, aquecimento: false, feitaEm: t });
        }
      }
    }
    const comida = criarDia(data, prefs);
    comida.refeicoes.forEach((r) => r.itens.forEach((i) => (i.feito = sorte() > 0.12)));
    comida.creatina = sorte() > 0.15 ? 5 : 0;
    if (d < 40) await banco.dias.put(comida);
    if (d % 2 === 0) await banco.pesos.put({ data, kg: Math.round((67.6 + (DIAS - d) * 0.036 + (sorte() - 0.5) * 0.9) * 10) / 10 });
  }
  await banco.sessoes.bulkPut(sessoes);
  await banco.series.bulkPut(series);
  await salvarPreferencias({ equipamentos: { 'barra-reta': true, anilhas: true, halteres: true, 'banco-supino': true, 'banco-ajustavel': true, 'leg-press': true, hack: false, 'polia-ajustavel': true, voador: true } });
}

semear().then(
  () => Object.assign(window, { __pronto: true }),
  (e) => console.error(e),
);
