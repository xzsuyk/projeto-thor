import { useEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent } from 'react';
import { apagarFoto, guardarFoto } from '../../banco/consultas.ts';
import type { AnguloFoto, DataISO, FotoProgresso } from '../../dominio/tipos.ts';
import { formatarData } from '../../logica/datas.ts';
import { maiuscula } from '../../logica/texto.ts';
import { vibrar } from '../../nucleo/aparelho.ts';
import { useFotos } from '../../nucleo/ganchos.ts';
import { Cena } from '../../ui/Cena.tsx';
import { Icone } from '../../ui/Icone.tsx';
import { Abas, Botao, Confirmar, Esqueleto, Folha, Link, Secao, avisar, avisarErro } from '../../ui/componentes.tsx';
import { Topicos } from '../../ui/pecas.tsx';

const ANGULOS = [
  { id: 'frente', nome: 'Frente' },
  { id: 'lado', nome: 'Lado' },
  { id: 'costas', nome: 'Costas' },
] as const;
const NOME = { frente: 'de frente', lado: 'de lado', costas: 'de costas' } as const;
const GRAUS = { frente: 0, lado: 90, costas: 180 } as const;
const DICAS = ['Mesmo lugar e mesma luz todo mês.', 'Celular na altura da cintura, a uns 2 metros.', 'Corpo solto, sem contrair.'];
const mesCurto = (d: DataISO): string => formatarData(d, 'curta').split(' ').slice(1).join(' ');

/** Imagem guardada no aparelho. O endereço temporário é liberado quando ela sai da tela. */
function Imagem({ blob, alt = '' }: { blob: Blob; alt?: string }) {
  const [url, setUrl] = useState<string>();
  useEffect(() => {
    const u = URL.createObjectURL(blob);
    setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [blob]);
  return url ? <img src={url} alt={alt} draggable={false} /> : null;
}

export function Fotos({ hoje }: { hoje: DataISO }) {
  const fotos = useFotos();
  const [angulo, setAngulo] = useState<AnguloFoto>('frente');
  const [guardando, setGuardando] = useState<AnguloFoto | null>(null);
  const [vendo, setVendo] = useState<string | null>(null);
  const [apagando, setApagando] = useState<FotoProgresso | null>(null);
  const [lados, setLados] = useState<{ antes?: string; depois?: string }>({});
  const [trocando, setTrocando] = useState<'antes' | 'depois' | null>(null);
  const meses = useMemo(() => [...new Set([hoje.slice(0, 7), ...(fotos ?? []).map((f) => f.mes)])].sort().reverse(), [fotos, hoje]);
  if (!fotos) return <div style={{ marginTop: 20 }}><Esqueleto altura={460} /></div>;

  const doAngulo = fotos.filter((f) => f.angulo === angulo);
  const antes = doAngulo.find((f) => f.id === lados.antes) ?? doAngulo[0];
  const depois = doAngulo.find((f) => f.id === lados.depois) ?? doAngulo.at(-1);
  const falta = ANGULOS.find((a) => !fotos.some((f) => f.mes === hoje.slice(0, 7) && f.angulo === a.id))?.id;
  const vista = fotos.find((f) => f.id === vendo);

  const apagar = (f: FotoProgresso): void => {
    setVendo(null);
    apagarFoto(f.id).then(() => avisar('Foto apagada.'), avisarErro);
  };

  return (
    <>
      <div style={{ marginTop: 14 }}>
        <Abas itens={ANGULOS} valor={angulo} aoMudar={(a) => (setAngulo(a), setLados({}))} rotulo="Ângulo da foto" />
      </div>
      <div className="progresso-palco sangra">
        {!antes || !depois ? (
          <div className="progresso-pose">
            <Cena key={angulo} id={null} altura="100%" enquadre={{ centro: [0, 0.8, 0], altura: 2.36, azimute: GRAUS[angulo] }} primarios={[]} secundarios={[]} rotulo={`Atleta parado ${NOME[angulo]}, como você deve ficar na foto`} />
            <div>
              <h2 className="subtitulo">Fique assim, {NOME[angulo]}</h2>
              <p className="apoio">Tire a primeira hoje. No mês que vem você compara as duas aqui.</p>
            </div>
          </div>
        ) : antes.id === depois.id ? (
          <div className="progresso-quadro">
            <Imagem blob={antes.imagem} alt={`Foto ${NOME[angulo]}, ${formatarData(antes.data, 'curta')}`} />
            <span className="etiqueta">{maiuscula(mesCurto(antes.data))}</span>
          </div>
        ) : (
          <Comparador antes={antes} depois={depois} angulo={angulo} aoTrocar={setTrocando} />
        )}
      </div>
      {antes && antes.id === depois?.id && (
        <p className="apoio" style={{ marginTop: 12 }}>
          Com a segunda foto {NOME[angulo]}, as duas aparecem aqui lado a lado.
        </p>
      )}
      <Botao variante={falta ? 'raio' : 'placa'} tamanho="grande" largo icone="camera" style={{ marginTop: 14 }} onClick={() => setGuardando(fotos.some((f) => f.mes === hoje.slice(0, 7) && f.angulo === angulo) ? (falta ?? angulo) : angulo)}>
        Guardar foto
      </Botao>
      <div className="progresso-frase" style={{ marginTop: 16 }}>
        <span style={{ color: 'var(--texto-2)' }}>
          <Icone nome="cadeado" tamanho={24} />
        </span>
        <p className="apoio">
          As fotos ficam só neste aparelho. O app não envia nenhuma para a internet. Antes de trocar de celular, faça um backup com fotos nos{' '}
          <Link para="ajustes" className="sublinha">
            Ajustes
          </Link>
          .
        </p>
      </div>

      <Secao titulo="Mês a mês">
        <div className="progresso-mural">
          <span />
          {ANGULOS.map((a) => (
            <span key={a.id} className="miudo">
              {a.nome}
            </span>
          ))}
          {meses.map((m) => (
            <Mes key={m} mes={m} fotos={fotos.filter((f) => f.mes === m)} atual={m === hoje.slice(0, 7)} aoVer={setVendo} aoGuardar={setGuardando} />
          ))}
        </div>
      </Secao>

      <Folha aberta={guardando !== null} aoFechar={() => setGuardando(null)} titulo="Guardar foto">
        <NovaFoto hoje={hoje} inicial={guardando ?? 'frente'} aoGuardar={(a) => (setGuardando(null), setAngulo(a), setLados({}))} />
      </Folha>
      <Folha aberta={trocando !== null} aoFechar={() => setTrocando(null)} titulo={trocando === 'antes' ? 'Foto da esquerda' : 'Foto da direita'}>
        <div className="progresso-escolha">
          {doAngulo.map((f) => {
            const outra = trocando === 'antes' ? depois : antes;
            const desta = trocando === 'antes' ? antes : depois;
            return (
              <button key={f.id} type="button" disabled={f.id === outra?.id} aria-pressed={f.id === desta?.id} onClick={() => (setLados({ antes: antes?.id, depois: depois?.id, [trocando!]: f.id }), setTrocando(null))}>
                <Imagem blob={f.miniatura} />
                <span className="miudo">{formatarData(f.data, 'curta')}</span>
              </button>
            );
          })}
        </div>
      </Folha>
      <Folha aberta={!!vista && !apagando} aoFechar={() => setVendo(null)} titulo={vista ? maiuscula(formatarData(vista.data, 'mes-ano')) : ''}>
        {vista && (
          <div className="pilha">
            {fotos
              .filter((f) => f.mes === vista.mes && f.angulo === vista.angulo)
              .reverse()
              .map((f) => (
                <figure key={f.id} className="progresso-inteira">
                  <Imagem blob={f.imagem} alt={`Foto ${NOME[f.angulo]}`} />
                  <figcaption className="linha entre">
                    <span className="apoio">
                      {maiuscula(NOME[f.angulo])}, {formatarData(f.data, 'curta')}
                    </span>
                    <Botao variante="perigo" tamanho="pequeno" icone="lixeira" onClick={() => setApagando(f)}>
                      Apagar
                    </Botao>
                  </figcaption>
                </figure>
              ))}
          </div>
        )}
      </Folha>
      <Confirmar
        aberta={apagando !== null}
        aoFechar={() => setApagando(null)}
        titulo="Apagar esta foto?"
        texto={apagando ? `A foto ${NOME[apagando.angulo]} de ${formatarData(apagando.data, 'curta')} sai deste aparelho e não volta.` : ''}
        acao="Apagar foto"
        aoConfirmar={() => apagando && apagar(apagando)}
      />
    </>
  );
}

/** Uma linha do mural: o mês e os três ângulos. */
function Mes({ mes, fotos, atual, aoVer, aoGuardar }: { mes: string; fotos: FotoProgresso[]; atual: boolean; aoVer: (id: string) => void; aoGuardar: (a: AnguloFoto) => void }) {
  const [nome, ano] = mesCurto(`${mes}-01`).split(' ');
  return (
    <>
      <p className="mes">
        <span className="forte">{maiuscula(nome)}</span>
        <span className="miudo">{ano}</span>
      </p>
      {ANGULOS.map((a) => {
        const deles = fotos.filter((f) => f.angulo === a.id);
        const f = deles.at(-1);
        if (f)
          return (
            <button key={a.id} type="button" aria-label={`Ver foto ${NOME[a.id]}, ${formatarData(f.data, 'mes-ano')}`} onClick={() => aoVer(f.id)}>
              <Imagem blob={f.miniatura} />
              {deles.length > 1 && <span className="conta">{deles.length}</span>}
            </button>
          );
        return atual ? (
          <button key={a.id} type="button" className="falta" aria-label={`Guardar foto ${NOME[a.id]} deste mês`} onClick={() => aoGuardar(a.id)}>
            <Icone nome="mais" />
          </button>
        ) : (
          <span key={a.id} className="sem" />
        );
      })}
    </>
  );
}

function NovaFoto({ hoje, inicial, aoGuardar }: { hoje: DataISO; inicial: AnguloFoto; aoGuardar: (a: AnguloFoto) => void }) {
  const [angulo, setAngulo] = useState(inicial);
  const [data, setData] = useState(hoje);
  const [ocupado, setOcupado] = useState(false);
  const camera = useRef<HTMLInputElement>(null);
  const galeria = useRef<HTMLInputElement>(null);
  const receber = (arquivo: File | undefined): void => {
    if (!arquivo) return;
    setOcupado(true);
    guardarFoto(arquivo, angulo, data)
      .then(() => {
        vibrar([8, 30, 12]);
        avisar(`Foto ${NOME[angulo]} guardada neste aparelho.`);
        aoGuardar(angulo);
      }, avisarErro)
      .finally(() => setOcupado(false));
  };
  return (
    <div className="pilha" style={{ '--g': '16px' } as CSSProperties}>
      <Abas itens={ANGULOS} valor={angulo} aoMudar={setAngulo} rotulo="Ângulo da foto" />
      <Topicos itens={DICAS} />
      <label className="pilha" style={{ '--g': '6px' } as CSSProperties}>
        <span className="miudo">Dia da foto</span>
        <input className="campo" type="date" value={data} max={hoje} onChange={(e) => e.target.value && setData(e.target.value)} />
      </label>
      <Botao variante="raio" tamanho="grande" largo icone="camera" disabled={ocupado} onClick={() => camera.current?.click()}>
        {ocupado ? 'Guardando' : 'Abrir a câmera'}
      </Botao>
      <Botao variante="placa" largo icone="galeria" disabled={ocupado} onClick={() => galeria.current?.click()}>
        Escolher da galeria
      </Botao>
      <input ref={camera} type="file" accept="image/*" capture="environment" hidden onChange={(e) => (receber(e.target.files?.[0]), (e.target.value = ''))} />
      <input ref={galeria} type="file" accept="image/*" hidden onChange={(e) => (receber(e.target.files?.[0]), (e.target.value = ''))} />
    </div>
  );
}

/** Duas fotos sobrepostas com um divisor que se arrasta. */
function Comparador({ antes, depois, angulo, aoTrocar }: { antes: FotoProgresso; depois: FotoProgresso; angulo: AnguloFoto; aoTrocar: (l: 'antes' | 'depois') => void }) {
  const [corte, setCorte] = useState(50);
  const caixa = useRef<HTMLDivElement>(null);
  const mover = (e: PointerEvent): void => {
    const r = caixa.current!.getBoundingClientRect();
    setCorte(Math.min(98, Math.max(2, ((e.clientX - r.left) / r.width) * 100)));
  };
  const iguais = antes.mes === depois.mes;
  const nome = (f: FotoProgresso): string => (iguais ? formatarData(f.data, 'dia-mes') : maiuscula(mesCurto(f.data)));
  return (
    <div className="progresso-quadro" ref={caixa} style={{ '--corte': `${corte}%` } as CSSProperties}>
      <Imagem blob={depois.imagem} alt={`Foto ${NOME[angulo]}, ${formatarData(depois.data, 'curta')}`} />
      <div className="frente">
        <Imagem blob={antes.imagem} alt={`Foto ${NOME[angulo]}, ${formatarData(antes.data, 'curta')}`} />
      </div>
      <div
        className="divisor"
        role="slider"
        tabIndex={0}
        aria-label="Divisor entre as duas fotos"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(corte)}
        onPointerDown={(e) => (e.currentTarget.setPointerCapture(e.pointerId), vibrar(6))}
        onPointerMove={(e) => e.currentTarget.hasPointerCapture(e.pointerId) && mover(e)}
        onKeyDown={(e) => (e.key === 'ArrowLeft' || e.key === 'ArrowRight') && (e.preventDefault(), setCorte((c) => Math.min(98, Math.max(2, c + (e.key === 'ArrowLeft' ? -4 : 4)))))}
      >
        <span>
          <Icone nome="voltar" tamanho={17} />
          <Icone nome="avancar" tamanho={17} />
        </span>
      </div>
      <button type="button" className="etiqueta" aria-label={`Trocar a foto da esquerda, ${nome(antes)}`} onClick={() => aoTrocar('antes')}>
        {nome(antes)}
        <Icone nome="descer" tamanho={16} />
      </button>
      <button type="button" className="etiqueta direita" aria-label={`Trocar a foto da direita, ${nome(depois)}`} onClick={() => aoTrocar('depois')}>
        {nome(depois)}
        <Icone nome="descer" tamanho={16} />
      </button>
    </div>
  );
}
