import { useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { version } from '../../package.json';
import '../estilos/ajustes.css';
import { exportarBackup, importarBackup, type ResumoImportacao } from '../banco/backup.ts';
import { pedirArmazenamentoFixo, salvarPreferencias } from '../banco/consultas.ts';
import { EXERCICIOS } from '../dados/exercicios/index.ts';
import { EQUIPAMENTOS_IDS } from '../dominio/ids.ts';
import type { ExercicioId, Incrementos, Perfil } from '../dominio/tipos.ts';
import { diasEntre, formatarData, hojeISO } from '../logica/datas.ts';
import { menorSubida } from '../logica/progressao.ts';
import { emLista, formatarKg, formatarNumero } from '../logica/texto.ts';
import { bipar, prepararSom, vibrar } from '../nucleo/aparelho.ts';
import { DIAS_LEMBRETE, gravarUltimoBackup, lerUltimoBackup } from '../nucleo/backup.ts';
import { useFotos, useHoje, usePreferencias, useSessaoAberta } from '../nucleo/ganchos.ts';
import { acharNoPlano } from '../nucleo/plano.ts';
import { Icone, type NomeIcone } from '../ui/Icone.tsx';
import { Botao, Cabecalho, Confirmar, Esqueleto, Folha, Interruptor, Link, Passo, Secao, avisar, avisarErro } from '../ui/componentes.tsx';
import { LinhaExercicio } from '../ui/pecas.tsx';

/* ---------- editar valores ---------- */

interface Campo {
  rotulo: string;
  unidade: string;
  passo: number;
  valor: number;
  min?: number;
  max?: number;
  /** Valores comuns, para acertar com um toque. */
  comuns?: number[];
}
interface Edicao {
  titulo: string;
  ajuda: string;
  campos: Campo[];
  salvar: (v: number[]) => Promise<void>;
}
const mensagem = (e: unknown): string => (e instanceof Error && e.message ? e.message : 'Não deu para salvar. Tente de novo.');
const Erro = ({ texto }: { texto: string }) =>
  texto ? (
    <p className="ajustes-erro" role="alert">
      <Icone nome="alerta" tamanho={20} />
      {texto}
    </p>
  ) : null;

function Editor({ edicao: { ajuda, campos, salvar }, aoFechar }: { edicao: Edicao; aoFechar: () => void }) {
  const [valores, setValores] = useState(campos.map((c) => c.valor));
  const [erro, setErro] = useState('');
  const mudar = (i: number, v: number): void => (setErro(''), setValores((a) => a.map((x, k) => (k === i ? v : x))));
  return (
    <div className="pilha" style={{ '--g': '18px' } as CSSProperties}>
      <p className="apoio">{ajuda}</p>
      {campos.map((c, i) => (
        <div key={c.rotulo} className="pilha" style={{ '--g': '8px' } as CSSProperties}>
          {campos.length > 1 && <p className="forte">{c.rotulo}</p>}
          {c.comuns && (
            <div className="ajustes-comuns">
              {c.comuns.map((v) => (
                <button key={v} type="button" className="chip" aria-pressed={valores[i] === v} onClick={() => (vibrar(6), mudar(i, v))}>
                  {formatarNumero(v)}
                </button>
              ))}
            </div>
          )}
          {/* Limite largo de propósito: quem recusa o valor, e explica, é o banco. */}
          <Passo valor={valores[i]} aoMudar={(v) => mudar(i, v)} passo={c.passo} min={c.min ?? 0} max={c.max ?? 99999} rotulo={c.rotulo.toLowerCase()} unidade={c.unidade} />
        </div>
      ))}
      <Erro texto={erro} />
      <Botao variante="raio" tamanho="grande" largo onClick={() => salvar(valores).then(() => (vibrar([8, 30, 12]), aoFechar()), (e: unknown) => setErro(mensagem(e)))}>
        Salvar
      </Botao>
    </div>
  );
}

function EditorAcademia({ atual, aoFechar }: { atual: string; aoFechar: () => void }) {
  const [nome, setNome] = useState(atual);
  const [erro, setErro] = useState('');
  const id = useId();
  return (
    <form
      className="pilha"
      style={{ '--g': '16px' } as CSSProperties}
      onSubmit={(e) => {
        e.preventDefault();
        mudarPerfil({ academia: nome.trim() }).then(aoFechar, (x: unknown) => setErro(mensagem(x)));
      }}
    >
      <label className="apoio" htmlFor={id}>
        O nome aparece na lista de máquinas. Pode ficar vazio.
      </label>
      <input id={id} className="campo" value={nome} autoComplete="off" enterKeyHint="done" placeholder="Nome da academia" onChange={(e) => (setErro(''), setNome(e.target.value))} />
      <Erro texto={erro} />
      <Botao type="submit" variante="raio" tamanho="grande" largo>
        Salvar
      </Botao>
    </form>
  );
}

const mudarPerfil = (m: Partial<Perfil>): Promise<void> => salvarPreferencias((p) => ({ perfil: { ...p.perfil, ...m } }));
const mudarPasso = (m: Partial<Incrementos>): Promise<void> => salvarPreferencias((p) => ({ incrementos: { ...p.incrementos, ...m } }));

/* ---------- backup ---------- */

const TIPO = 'application/json';

/** O Android só compartilha alguns tipos, e JSON costuma ficar de fora. O mesmo conteúdo como texto passa, e o app lê os dois. */
function paraCompartilhar(b: Blob, nome: string): File | undefined {
  return [new File([b], `${nome}.json`, { type: TIPO }), new File([b], `${nome}.txt`, { type: 'text/plain' })].find((f) => navigator.canShare?.({ files: [f] }));
}
const podeCompartilhar = (): boolean => 'share' in navigator && !!paraCompartilhar(new Blob(['{}']), 'teste');

function baixar(b: Blob, nome: string): void {
  const url = URL.createObjectURL(b);
  Object.assign(document.createElement('a'), { href: url, download: `${nome}.json` }).click();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

/** null quando a pessoa fechou o menu de compartilhar sem escolher. */
async function entregar(b: Blob, nome: string, compartilhar: boolean): Promise<'enviado' | 'baixado' | null> {
  const arquivo = compartilhar && 'share' in navigator ? paraCompartilhar(b, nome) : undefined;
  if (arquivo) {
    try {
      await navigator.share({ files: [arquivo], title: 'Backup do Projeto Thor' });
      return 'enviado';
    } catch (e) {
      if (e instanceof DOMException && e.name === 'AbortError') return null;
    }
  }
  baixar(b, nome);
  return 'baixado';
}

const tamanho = (bytes: number): string => (bytes < 1e5 ? 'menos de 0,1 MB' : `${formatarNumero(bytes / 1e6, 1)} MB`);
const contar = (n: number, um: string, varios: string): string | false => n > 0 && `${formatarNumero(n)} ${n === 1 ? um : varios}`;
function descrever(r: ResumoImportacao): string {
  const partes = [contar(r.sessoes, 'treino', 'treinos'), contar(r.pesos, 'pesagem', 'pesagens'), contar(r.dias, 'dia de comida', 'dias de comida'), contar(r.fotos, 'foto', 'fotos')].filter((x) => x !== false);
  return partes.length ? `Backup importado: ${emLista(partes)}.` : 'Backup importado. Não havia nenhum registro novo.';
}

function FolhaImportar({ arquivo, aoFechar, treinoAberto }: { arquivo: File; aoFechar: () => void; treinoAberto: boolean }) {
  const [modo, setModo] = useState<'mesclar' | 'substituir'>('mesclar');
  const [perguntar, setPerguntar] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState('');
  const importar = (): void => {
    setOcupado(true);
    importarBackup(arquivo, modo).then(
      (r) => (vibrar([8, 30, 12]), avisar(descrever(r), { segundos: 6 }), aoFechar()),
      (e: unknown) => (setErro(mensagem(e)), setOcupado(false)),
    );
  };
  const opcao = (m: typeof modo, titulo: string, texto: string) => (
    <button type="button" role="radio" aria-checked={modo === m} className="ajustes-modo" onClick={() => (vibrar(6), setErro(''), setModo(m))}>
      <span className="bolinha" />
      <span>
        <span className="forte">{titulo}</span>
        <span className="apoio">{texto}</span>
      </span>
    </button>
  );
  return (
    <>
      <Folha aberta={!perguntar} aoFechar={aoFechar} titulo="Importar backup">
        <div className="pilha" style={{ '--g': '14px' } as CSSProperties}>
          <p className="miudo" style={{ overflowWrap: 'anywhere' }}>
            {arquivo.name}, {tamanho(arquivo.size)}
          </p>
          <div role="radiogroup" aria-label="Como importar" className="pilha" style={{ '--g': '10px' } as CSSProperties}>
            {opcao('mesclar', 'Somar ao que já existe', 'Nada daqui é apagado. Entra só o que falta e, se os dois tiverem o mesmo registro, fica o deste aparelho.')}
            {opcao('substituir', 'Substituir tudo', 'Apaga o que está neste aparelho e deixa igual ao arquivo. Bom para celular novo ou para voltar atrás.')}
          </div>
          <Erro texto={erro} />
          <Botao variante="raio" tamanho="grande" largo disabled={ocupado} onClick={() => (modo === 'mesclar' ? importar() : setPerguntar(true))}>
            {ocupado ? 'Importando' : modo === 'mesclar' ? 'Somar' : 'Substituir'}
          </Botao>
        </div>
      </Folha>
      <Confirmar
        aberta={perguntar}
        aoFechar={() => setPerguntar(false)}
        titulo="Substituir tudo?"
        texto={`Treinos, pesagens, comida e ajustes deste aparelho serão apagados e não dá para desfazer.${treinoAberto ? ' O treino em andamento também sai.' : ''} As fotos daqui só saem se o arquivo trouxer outras. Na dúvida, faça um backup antes.`}
        acao="Apagar e substituir"
        aoConfirmar={importar}
      />
    </>
  );
}

/* ---------- tela ---------- */

const Valor = ({ nome, children, aoTocar, sub, largo }: { nome: string; children: ReactNode; aoTocar: () => void; sub?: string; largo?: boolean }) => (
  <button type="button" className={`ajustes-valor${largo ? ' largo' : ''}`} onClick={aoTocar}>
    <span className="cresce">
      <span className="nome">{nome}</span>
      {sub && <span className="miudo">{sub}</span>}
    </span>
    <span className="numero">{children}</span>
  </button>
);
const Liga = ({ icone, nome, sub, ligado, aoMudar, children }: { icone: NomeIcone; nome: string; sub: string; ligado: boolean; aoMudar: (v: boolean) => void; children?: ReactNode }) => (
  <div className="item">
    <Icone nome={icone} className="fraco" />
    <span className="cresce">
      <span className="forte">{nome}</span>
      <span className="miudo" style={{ display: 'block' }}>
        {sub}
      </span>
      {children}
    </span>
    <Interruptor ligado={ligado} aoMudar={aoMudar} rotulo={nome} />
  </div>
);

export default function Ajustes() {
  const hoje = useHoje();
  const prefs = usePreferencias();
  const aberta = useSessaoAberta();
  const fotos = useFotos();
  const [edicao, setEdicao] = useState<Edicao | null>(null);
  const [academia, setAcademia] = useState(false);
  const [arquivo, setArquivo] = useState<File | null>(null);
  const [ultimo, setUltimo] = useState(lerUltimoBackup);
  const [comFotos, setComFotos] = useState(true);
  const [ocupado, setOcupado] = useState(false);
  const [compartilha] = useState(podeCompartilhar);
  const [espaco, setEspaco] = useState<{ protegido: boolean | null; uso: number | null }>();
  const escolher = useRef<HTMLInputElement>(null);

  const medir = async (): Promise<void> => {
    const s = navigator.storage;
    const [protegido, uso] = await Promise.all([s?.persisted?.().catch(() => null) ?? null, s?.estimate?.().then((e) => e.usage ?? null, () => null) ?? null]);
    setEspaco({ protegido, uso });
  };
  useEffect(() => void medir(), []);

  if (!prefs || !fotos || aberta === undefined)
    return (
      <main className="tela pilha">
        <Cabecalho titulo="Ajustes" />
        <Esqueleto altura={320} />
        <Esqueleto altura={160} />
      </main>
    );

  const { perfil, incrementos: inc } = prefs;
  const trocas = Object.entries(prefs.trocas) as [ExercicioId, ExercicioId][];
  const marcados = Object.keys(prefs.equipamentos).length;
  const semBackup = diasEntre(ultimo ?? perfil.dataInicio, hoje);
  const atrasado = semBackup >= DIAS_LEMBRETE;
  const bytesFotos = fotos.reduce((t, f) => t + f.imagem.size + f.miniatura.size, 0);
  const subida = menorSubida(EXERCICIOS['supino-reto'], inc);

  const fazerBackup = async (compartilhar: boolean): Promise<void> => {
    setOcupado(true);
    try {
      const b = await exportarBackup({ fotos: comFotos && fotos.length > 0 });
      const destino = await entregar(b, `projeto-thor-${hojeISO()}`, compartilhar);
      if (!destino) return;
      const dia = hojeISO();
      gravarUltimoBackup(dia);
      setUltimo(dia);
      avisar(destino === 'enviado' ? 'Backup enviado.' : 'Backup baixado. Procure na pasta de downloads.');
    } catch (e) {
      avisarErro(e);
    } finally {
      setOcupado(false);
    }
  };

  const desfazerTroca = (de: ExercicioId, para: ExercicioId): void => {
    const gravar = (v?: ExercicioId) =>
      salvarPreferencias((p) => {
        const novas = { ...p.trocas };
        if (v) novas[de] = v;
        else delete novas[de];
        return { trocas: novas };
      });
    vibrar(8);
    gravar().then(() => avisar(`${EXERCICIOS[de].nomeCurto} voltou ao plano.`, { acao: { nome: 'Desfazer', fazer: () => void gravar(para).catch(avisarErro) } }), avisarErro);
  };

  const peso = (rotulo: string, ajuda: string, comuns: number[], chave: 'menorAnilha' | 'halter' | 'maquina' | 'polia') => () =>
    setEdicao({ titulo: rotulo, ajuda, campos: [{ rotulo, unidade: 'kg', passo: 0.25, valor: inc[chave], comuns }], salvar: ([v]) => mudarPasso({ [chave]: v }) });

  return (
    <main className="tela ajustes">
      <Cabecalho titulo="Ajustes" />

      {atrasado && (
        <div className="cartao raio ajustes-lembrete">
          <p className="forte">{ultimo ? `Faz ${semBackup} dias que você não salva um backup` : `São ${semBackup} dias de registro sem nenhum backup`}</p>
          <p className="apoio">Seus treinos só existem neste celular. Se ele quebrar ou sumir, eles vão junto.</p>
          <Botao tamanho="pequeno" icone="enviar" disabled={ocupado} onClick={() => void fazerBackup(true)}>
            {ocupado ? 'Preparando' : 'Fazer backup agora'}
          </Botao>
        </div>
      )}

      <section className="ajustes-ficha" aria-label="Seu perfil">
        <Valor
          largo
          nome="Meta de peso"
          sub={`em ${perfil.prazoMeses} ${perfil.prazoMeses === 1 ? 'mês' : 'meses'}, desde ${formatarData(perfil.dataInicio, 'curta')}`}
          aoTocar={() =>
            setEdicao({
              titulo: 'Meta de peso',
              ajuda: 'A faixa em que você quer chegar. O gráfico de peso e as sugestões de calorias usam estes números.',
              campos: [
                { rotulo: 'Mínima', unidade: 'kg', passo: 0.5, valor: perfil.metaMin },
                { rotulo: 'Máxima', unidade: 'kg', passo: 0.5, valor: perfil.metaMax },
              ],
              salvar: ([metaMin, metaMax]) => mudarPerfil({ metaMin, metaMax }),
            })
          }
        >
          {formatarNumero(perfil.metaMin)} a {formatarNumero(perfil.metaMax)}
          <small>kg</small>
        </Valor>
        <Valor nome="Peso inicial" aoTocar={() => setEdicao({ titulo: 'Peso inicial', ajuda: 'O peso do dia em que você começou. O de hoje se anota na tela Hoje.', campos: [{ rotulo: 'Peso inicial', unidade: 'kg', passo: 0.1, valor: perfil.pesoInicial }], salvar: ([pesoInicial]) => mudarPerfil({ pesoInicial }) })}>
          {formatarNumero(perfil.pesoInicial)}
          <small>kg</small>
        </Valor>
        <Valor nome="Altura" aoTocar={() => setEdicao({ titulo: 'Altura', ajuda: 'Sua altura em centímetros.', campos: [{ rotulo: 'Altura', unidade: 'cm', passo: 1, valor: perfil.alturaCm }], salvar: ([alturaCm]) => mudarPerfil({ alturaCm }) })}>
          {formatarNumero(perfil.alturaCm)}
          <small>cm</small>
        </Valor>
        <Valor
          nome="Ganho por semana"
          aoTocar={() =>
            setEdicao({
              titulo: 'Ganho por semana',
              ajuda: 'O ritmo que você quer. Muito acima disso, boa parte do ganho costuma ser gordura.',
              campos: [
                { rotulo: 'Mínimo', unidade: 'kg por semana', passo: 0.05, valor: perfil.ganhoSemanalMin },
                { rotulo: 'Máximo', unidade: 'kg por semana', passo: 0.05, valor: perfil.ganhoSemanalMax },
              ],
              salvar: ([ganhoSemanalMin, ganhoSemanalMax]) => mudarPerfil({ ganhoSemanalMin, ganhoSemanalMax }),
            })
          }
        >
          {formatarNumero(perfil.ganhoSemanalMin)} a {formatarNumero(perfil.ganhoSemanalMax)}
          <small>kg</small>
        </Valor>
        <Valor nome="Prazo" aoTocar={() => setEdicao({ titulo: 'Prazo', ajuda: 'Em quantos meses você quer chegar à meta, contando do começo.', campos: [{ rotulo: 'Prazo', unidade: 'meses', passo: 1, valor: perfil.prazoMeses, comuns: [6, 9, 12, 18] }], salvar: ([prazoMeses]) => mudarPerfil({ prazoMeses }) })}>
          {perfil.prazoMeses}
          <small>{perfil.prazoMeses === 1 ? 'mês' : 'meses'}</small>
        </Valor>
        <button type="button" className="ajustes-valor largo" onClick={() => setAcademia(true)}>
          <span className="nome">Academia</span>
          <span className="subtitulo corta">{perfil.academia || 'Sem nome'}</span>
        </button>
      </section>

      <Secao titulo="Comida por dia">
        <div className="ajustes-trio">
          <Valor nome="Calorias" aoTocar={() => setEdicao({ titulo: 'Calorias por dia', ajuda: 'A meta nova já vale hoje. Os dias que passaram não mudam.', campos: [{ rotulo: 'Calorias', unidade: 'kcal', passo: 50, valor: prefs.metaKcal }], salvar: ([metaKcal]) => salvarPreferencias({ metaKcal }) })}>
            {formatarNumero(prefs.metaKcal)}
          </Valor>
          <Valor nome="Proteína" aoTocar={() => setEdicao({ titulo: 'Proteína por dia', ajuda: 'A meta nova já vale hoje. Os dias que passaram não mudam.', campos: [{ rotulo: 'Proteína', unidade: 'g', passo: 5, valor: prefs.metaProteina }], salvar: ([metaProteina]) => salvarPreferencias({ metaProteina }) })}>
            {formatarNumero(prefs.metaProteina)}
            <small>g</small>
          </Valor>
          <Valor nome="Creatina" aoTocar={() => setEdicao({ titulo: 'Creatina por dia', ajuda: 'De 3 a 5 g por dia, em qualquer horário, inclusive nos dias sem treino.', campos: [{ rotulo: 'Creatina', unidade: 'g', passo: 1, valor: prefs.creatinaG, min: 3, max: 5, comuns: [3, 4, 5] }], salvar: ([g]) => salvarPreferencias({ creatinaG: Math.round(g) }) })}>
            {formatarNumero(prefs.creatinaG)}
            <small>g</small>
          </Valor>
        </div>
      </Secao>

      <Secao titulo="Cargas da sua academia">
        <p className="apoio" style={{ marginBottom: 6 }}>
          A sugestão de carga sobe pelo menor peso que existe aí. Com estes números, o supino sobe {formatarKg(subida)} por vez.
        </p>
        <div className="lista">
          <Valor nome="Barra vazia" sub="Entra na conta das anilhas" aoTocar={() => setEdicao({ titulo: 'Barra vazia', ajuda: 'A olímpica costuma ter 20 kg. Se não houver número na barra, pergunte a um professor.', campos: [{ rotulo: 'Barra vazia', unidade: 'kg', passo: 0.5, valor: prefs.barraKg, comuns: [10, 12, 15, 20] }], salvar: ([barraKg]) => salvarPreferencias({ barraKg }) })}>
            {formatarNumero(prefs.barraKg)}
            <small>kg</small>
          </Valor>
          <Valor nome="Menor anilha" sub="Uma de cada lado: a barra sobe o dobro" aoTocar={peso('Menor anilha', 'A mais leve que existe na academia. Como vai uma de cada lado, a carga da barra sobe o dobro dela.', [0.5, 1, 1.25, 2, 2.5], 'menorAnilha')}>
            {formatarNumero(inc.menorAnilha)}
            <small>kg</small>
          </Valor>
          <Valor nome="Halteres" sub="De um par para o próximo" aoTocar={peso('Halteres', 'Quanto muda de um halter para o próximo no suporte. Se varia, use a diferença nos pesos que você levanta.', [1, 2, 2.5], 'halter')}>
            {formatarNumero(inc.halter)}
            <small>kg</small>
          </Valor>
          <Valor nome="Máquinas" sub="De uma placa para a próxima" aoTocar={peso('Máquinas', 'Quanto pesa cada placa a mais na pilha das máquinas.', [2.5, 5, 7, 10], 'maquina')}>
            {formatarNumero(inc.maquina)}
            <small>kg</small>
          </Valor>
          <Valor nome="Polias" sub="De uma placa para a próxima" aoTocar={peso('Polias', 'Quanto pesa cada placa a mais na pilha das polias.', [2.5, 5, 7, 10], 'polia')}>
            {formatarNumero(inc.polia)}
            <small>kg</small>
          </Valor>
        </div>
      </Secao>

      <Secao titulo="Durante o treino">
        <div className="lista">
          <Liga icone="som" nome="Som" sub="Três bipes quando o descanso acaba" ligado={prefs.som} aoMudar={(som) => void salvarPreferencias({ som }).catch(avisarErro)}>
            <Botao tamanho="pequeno" icone="tocar" style={{ margin: '10px 0 4px' }} onClick={() => (prepararSom(), bipar(), avisar('Não ouviu? Aumente o volume de mídia do celular.'))}>
              Testar som
            </Botao>
          </Liga>
          <Liga icone="vibrar" nome="Vibração" sub="Avisa o fim do descanso no bolso" ligado={prefs.vibracao} aoMudar={(vibracao) => void salvarPreferencias({ vibracao }).catch(avisarErro)} />
          <Liga icone="celular" nome="Tela sempre ligada" sub={'wakeLock' in navigator ? 'Não apaga enquanto o treino está aberto' : 'Este navegador não permite'} ligado={prefs.telaLigada} aoMudar={(telaLigada) => void salvarPreferencias({ telaLigada }).catch(avisarErro)} />
        </div>
      </Secao>

      <Secao titulo="Trocas permanentes">
        {trocas.length === 0 ? (
          <p className="apoio">Nenhuma. O plano está com os exercícios originais. Para trocar um deles, abra o exercício e escolha outro.</p>
        ) : (
          <div className="lista">
            {trocas.map(([de, para]) => (
              <div key={de} className="ajustes-troca">
                <LinhaExercicio exercicio={EXERCICIOS[para]} para={`exercicio/${para}`} sub={`No lugar de ${EXERCICIOS[de].nomeCurto.charAt(0).toLowerCase()}${EXERCICIOS[de].nomeCurto.slice(1)}${acharNoPlano(de, {}).length ? `, ${emLista(acharNoPlano(de, {}).map((x) => x.treino.nome))}` : ''}`} fim={<span />} />
                <Botao tamanho="pequeno" onClick={() => desfazerTroca(de, para)} aria-label={`Voltar para ${EXERCICIOS[de].nomeCurto}`}>
                  Voltar
                </Botao>
              </div>
            ))}
          </div>
        )}
      </Secao>

      <Secao titulo="Máquinas da sua unidade">
        <Link para={marcados && marcados < EQUIPAMENTOS_IDS.length ? 'maquinas?falta=1' : 'maquinas'} className="cartao">
          <span className="linha">
            <Icone nome="maquina" tamanho={28} />
            <span className="cresce numero ajustes-marcadas">
              {marcados}
              <small>de {EQUIPAMENTOS_IDS.length} marcadas</small>
            </span>
            <span className="forte" style={{ color: 'var(--raio)' }}>
              {marcados === 0 ? 'Marcar' : marcados < EQUIPAMENTOS_IDS.length ? 'Continuar' : 'Rever'}
            </span>
          </span>
        </Link>
      </Secao>

      <Secao titulo="Seus dados">
        <div className="cartao ajustes-dados">
          <div className="linha" style={{ alignItems: 'flex-start' }}>
            <Icone nome={atrasado ? 'alerta' : 'escudo'} className={atrasado ? 'ajustes-alerta' : undefined} />
            <div className="cresce">
              <p className="forte">{ultimo ? `Último backup: ${ultimo === hoje ? 'hoje' : formatarData(ultimo, 'curta')}` : 'Nenhum backup ainda'}</p>
              <p className="miudo">Um arquivo com treinos, pesagens, comida e ajustes. Guarde fora do celular.</p>
            </div>
          </div>
          {fotos.length > 0 && (
            <div className="linha">
              <span className="cresce">
                <span className="forte">Incluir fotos de progresso</span>
                <span className="miudo" style={{ display: 'block' }}>
                  {fotos.length} {fotos.length === 1 ? 'foto' : 'fotos'}, {tamanho(bytesFotos)} a mais
                </span>
              </span>
              <Interruptor ligado={comFotos} aoMudar={setComFotos} rotulo="Incluir fotos de progresso" />
            </div>
          )}
          <div className="pilha" style={{ '--g': '10px' } as CSSProperties}>
            <Botao variante="raio" largo icone={compartilha ? 'enviar' : 'baixar'} disabled={ocupado} onClick={() => void fazerBackup(true)}>
              {ocupado ? 'Preparando' : 'Fazer backup'}
            </Botao>
            {compartilha && (
              <Botao largo icone="baixar" disabled={ocupado} onClick={() => void fazerBackup(false)}>
                Baixar no celular
              </Botao>
            )}
            <Botao largo onClick={() => escolher.current?.click()}>
              Importar backup
            </Botao>
          </div>
          <input
            ref={escolher}
            type="file"
            accept=".json,.txt,application/json,text/plain"
            hidden
            aria-label="Arquivo de backup"
            onChange={(e) => {
              setArquivo(e.target.files?.[0] ?? null);
              e.target.value = '';
            }}
          />
        </div>
        {espaco && (
          <div className="ajustes-espaco">
            <p className="apoio">
              {espaco.protegido === null
                ? 'Este navegador não informa se protege os dados.'
                : espaco.protegido
                  ? 'Armazenamento protegido: o celular não apaga seus dados para liberar espaço.'
                  : 'Armazenamento sem proteção: se faltar espaço, o celular pode apagar seus dados.'}
              {espaco.uso !== null && ` O app ocupa ${tamanho(espaco.uso)}.`} Remover o app ou limpar os dados do navegador apaga tudo.
            </p>
            {espaco.protegido === false && (
              <Botao
                variante="fantasma"
                onClick={() =>
                  void pedirArmazenamentoFixo().then((ok) => {
                    avisar(ok ? 'Armazenamento protegido.' : 'O navegador ainda não liberou. Instale o app na tela inicial e tente de novo.', { segundos: 5 });
                    void medir();
                  })
                }
              >
                Pedir proteção
              </Botao>
            )}
          </div>
        )}
      </Secao>

      <Link para="creditos" className="item ajustes-sobre">
        <span className="cresce">
          <span className="forte">Créditos e fontes</span>
          <span className="miudo" style={{ display: 'block' }}>
            Projeto Thor, versão {version}
          </span>
        </span>
        <Icone nome="avancar" tamanho={18} className="fraco" />
      </Link>

      {edicao && (
        <Folha aberta aoFechar={() => setEdicao(null)} titulo={edicao.titulo}>
          <Editor edicao={edicao} aoFechar={() => setEdicao(null)} />
        </Folha>
      )}
      <Folha aberta={academia} aoFechar={() => setAcademia(false)} titulo="Academia">
        <EditorAcademia atual={perfil.academia} aoFechar={() => setAcademia(false)} />
      </Folha>
      {arquivo && <FolhaImportar arquivo={arquivo} aoFechar={() => setArquivo(null)} treinoAberto={!!aberta} />}
    </main>
  );
}
