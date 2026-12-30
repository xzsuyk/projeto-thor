import { useMemo, useState } from 'react';
import '../estilos/biblioteca.css';
import { EXERCICIOS } from '../dados/exercicios/index.ts';
import { MUSCULOS, NOME_GRUPO } from '../dados/musculos.ts';
import { TREINOS } from '../dados/treinos.ts';
import type { Exercicio, GrupoMuscular, TipoCarga } from '../dominio/tipos.ts';
import { usePreferencias } from '../nucleo/ganchos.ts';
import { capaDe, disponivel, exercicioDoItem } from '../nucleo/plano.ts';
import { ir, type Rota } from '../nucleo/rotas.ts';
import { Icone } from '../ui/Icone.tsx';
import { Botao, BotaoIcone, Cabecalho, Esqueleto, Link, Vazio } from '../ui/componentes.tsx';

const TIPOS: Record<TipoCarga, string> = { barra: 'Barra', halter: 'Halter', maquina: 'Máquina', polia: 'Polia', 'peso-corporal': 'Peso do corpo' };

/** Traz para a vista o filtro aceso que ficou fora da faixa. */
const mostrar = (el: HTMLElement | null): void => el?.scrollIntoView({ block: 'nearest', inline: 'center' });
const simples = (t: string): string => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const gruposDe = (e: Exercicio): GrupoMuscular[] => [...new Set(e.musculos.primarios.map((m) => MUSCULOS[m].grupo))];

const TODOS = Object.values(EXERCICIOS).map((exercicio) => {
  const grupos = gruposDe(exercicio);
  return {
    exercicio,
    grupos,
    nome: simples(`${exercicio.nome} ${exercicio.nomeCurto}`),
    outros: simples(exercicio.outrosNomes.join(' ')),
    musculos: simples([...exercicio.musculos.primarios.map((m) => MUSCULOS[m].nome), ...grupos.map((g) => NOME_GRUPO[g])].join(' ')),
  };
});
type Ficha = (typeof TODOS)[number];
const GRUPOS = (Object.keys(NOME_GRUPO) as GrupoMuscular[]).filter((g) => TODOS.some((f) => f.grupos.includes(g)));

/** Menor vem antes: nome, outros nomes, músculo. null = não combina. */
function posicao(f: Ficha, palavras: string[]): number | null {
  const textos = [f.nome, `${f.nome} ${f.outros}`, `${f.nome} ${f.outros} ${f.musculos}`];
  const i = textos.findIndex((t) => palavras.every((p) => t.includes(p)));
  return i < 0 ? null : i;
}

export default function Biblioteca({ rota }: { rota: Rota }) {
  const prefs = usePreferencias();
  const [texto, setTexto] = useState(rota.busca.get('busca') ?? '');
  const grupo = GRUPOS.find((g) => g === rota.busca.get('grupo'));
  const tipo = (Object.keys(TIPOS) as TipoCarga[]).find((t) => t === rota.busca.get('tipo'));
  const soTem = rota.busca.has('tem');
  const marcados = prefs?.equipamentos;

  const { lista, semMarca } = useMemo(() => {
    const palavras = simples(texto).split(/\s+/).filter(Boolean);
    const achados = TODOS.filter((f) => (!grupo || f.grupos.includes(grupo)) && (!tipo || f.exercicio.tipoCarga === tipo))
      .map((f) => ({ f, p: posicao(f, palavras) }))
      .filter((x) => x.p !== null)
      .sort((a, b) => a.p! - b.p!)
      .map((x) => x.f);
    if (!soTem || !marcados) return { lista: achados, semMarca: 0 };
    return {
      lista: achados.filter((f) => disponivel(f.exercicio, marcados) === 'sim'),
      semMarca: achados.filter((f) => disponivel(f.exercicio, marcados) === 'talvez').length,
    };
  }, [texto, grupo, tipo, soTem, marcados]);

  if (!prefs)
    return (
      <main className="tela pilha">
        <Cabecalho titulo="Biblioteca" padrao="treino" />
        <Esqueleto altura={50} />
        <Esqueleto altura={420} />
      </main>
    );

  const mudar = (m: Record<string, string | undefined>): void => {
    const busca = new URLSearchParams(rota.busca);
    for (const [chave, valor] of Object.entries(m)) valor ? busca.set(chave, valor) : busca.delete(chave);
    const novo = `biblioteca${busca.size ? `?${busca}` : ''}`;
    if (novo === rota.endereco) return;
    scrollTo(0, 0);
    ir(novo, { substituir: true });
  };
  const digitar = (v: string): void => (setTexto(v), mudar({ busca: v.trim() || undefined }));
  const limpar = (): void => (setTexto(''), mudar({ busca: undefined, grupo: undefined, tipo: undefined, tem: undefined }));

  const secoes = texto.trim() || grupo ? [{ nome: `${lista.length} ${lista.length === 1 ? 'exercício' : 'exercícios'}`, fichas: lista }] : GRUPOS.map((g) => ({ nome: NOME_GRUPO[g], fichas: lista.filter((f) => f.grupos[0] === g) })).filter((s) => s.fichas.length);

  return (
    <main className="tela">
      <div className="biblioteca-topo sangra">
        <div className="biblioteca-busca">
          <Cabecalho padrao="treino" />
          <label className="biblioteca-campo">
            <Icone nome="buscar" tamanho={20} className="fraco" />
            <input className="campo" type="text" inputMode="search" enterKeyHint="search" autoComplete="off" placeholder="Nome ou músculo" aria-label="Buscar exercício" value={texto} onChange={(e) => digitar(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} />
            {texto && <BotaoIcone icone="fechar" rotulo="Limpar busca" onClick={() => digitar('')} />}
          </label>
        </div>
        <div className="rolo biblioteca-grupos" role="group" aria-label="Grupo muscular">
          {GRUPOS.map((g) => (
            <button key={g} ref={g === grupo ? mostrar : undefined} type="button" className="chip" aria-pressed={g === grupo} onClick={() => mudar({ grupo: g === grupo ? undefined : g })}>
              {NOME_GRUPO[g]}
            </button>
          ))}
        </div>
      </div>

      <div className="rolo biblioteca-tipos" role="group" aria-label="Tipo de equipamento">
        <button type="button" className="chip" aria-pressed={soTem} onClick={() => mudar({ tem: soTem ? undefined : '1' })}>
          <Icone nome={soTem ? 'certo' : 'maquina'} tamanho={18} />
          Só o que tem na minha unidade
        </button>
        {(Object.entries(TIPOS) as [TipoCarga, string][]).map(([id, nome]) => (
          <button key={id} ref={id === tipo ? mostrar : undefined} type="button" className="chip" aria-pressed={id === tipo} onClick={() => mudar({ tipo: id === tipo ? undefined : id })}>
            {nome}
          </button>
        ))}
      </div>

      {semMarca > 0 && lista.length > 0 && (
        <Link para="maquinas" className="item biblioteca-marcar">
          <span className="cresce apoio">
            {semMarca === 1 ? 'Mais 1 exercício depende' : `Mais ${semMarca} exercícios dependem`} de equipamento que você ainda não marcou.
          </span>
          <span className="forte">Marcar</span>
        </Link>
      )}

      {lista.length === 0 && (
        <div style={{ marginTop: 18 }}>
          {semMarca > 0 ? (
            <Vazio icone="maquina" titulo="Falta marcar o que a sua unidade tem">
              <p>Com as máquinas marcadas, aparecem aqui só os exercícios que dá para fazer nela.</p>
              <Botao style={{ marginTop: 16 }} onClick={() => ir('maquinas')}>
                Marcar máquinas
              </Botao>
            </Vazio>
          ) : (
            <Vazio icone="buscar" titulo="Nenhum exercício com esses filtros">
              <p>Tente outro nome, ou tire os filtros para ver todos.</p>
              <Botao style={{ marginTop: 16 }} onClick={limpar}>
                Ver todos
              </Botao>
            </Vazio>
          )}
        </div>
      )}

      {secoes.map((s) => s.fichas.length > 0 && (
        <section key={s.nome} className="biblioteca-secao">
          <h2 className="subtitulo">{s.nome}</h2>
          <ul className="biblioteca-parede">
            {s.fichas.map(({ exercicio: e }) => {
              const treinos = TREINOS.filter((t) => t.itens.some((i) => exercicioDoItem(i, prefs.trocas).id === e.id));
              const tem = disponivel(e, prefs.equipamentos);
              return (
                <li key={e.id}>
                  <Link para={`exercicio/${e.id}`} className={tem === 'nao' ? 'falta' : undefined}>
                    <img src={capaDe(e.id)} alt="" width={640} height={640} loading="lazy" decoding="async" />
                    <span className="forte">{e.nomeCurto}</span>
                    <span className="miudo">{tem === 'nao' ? 'Não tem na unidade' : TIPOS[e.tipoCarga]}</span>
                    {treinos.length > 0 && <span className="miudo biblioteca-plano">{treinos.map((t) => t.nome).join(' e ')}</span>}
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </main>
  );
}
