import licencaLetra from '@fontsource-variable/archivo/LICENSE?raw';
import '../estilos/ajustes.css';
import { ALIMENTOS } from '../dados/alimentos.ts';
import { EQUIPAMENTOS } from '../dados/equipamentos.ts';
import { EXERCICIOS } from '../dados/exercicios/index.ts';
import { FOTOS_EQUIPAMENTOS, FOTOS_EXERCICIOS, NOTA_FOTOS } from '../dados/fotos.ts';
import type { EquipamentoId, ExercicioId, Foto } from '../dominio/tipos.ts';
import type { ReactNode } from 'react';
import { Icone } from '../ui/Icone.tsx';
import { Cabecalho, Secao } from '../ui/componentes.tsx';

const EQUIPAMENTO = Object.entries(FOTOS_EQUIPAMENTOS).flatMap(([id, fotos]) => fotos.map((foto) => ({ foto, de: EQUIPAMENTOS[id as EquipamentoId].nome })));
const EXERCICIO = Object.entries(FOTOS_EXERCICIOS).flatMap(([id, fotos]) => fotos.map((foto) => ({ foto, de: EXERCICIOS[id as ExercicioId].nomeCurto })));
const TODAS = [...EQUIPAMENTO, ...EXERCICIO];
const AUTORES = new Set(TODAS.map((f) => f.foto.autor)).size;
const daTaco = ALIMENTOS.filter((a) => a.fonte.startsWith('TACO')).length;

const Fora = ({ href, children }: { href: string; children: ReactNode }) => (
  <a href={href} target="_blank" rel="noreferrer">
    {children}
  </a>
);
const Abrir = ({ nome, children }: { nome: string; children: ReactNode }) => (
  <details>
    <summary>
      {nome}
      <Icone nome="descer" tamanho={16} />
    </summary>
    {children}
  </details>
);

const Lista = ({ titulo, itens }: { titulo: string; itens: { foto: Foto; de: string }[] }) => (
  <Secao titulo={titulo}>
    <ul className="lista">
      {itens.map(({ foto, de }) => (
        <li key={foto.arquivo} className="creditos-foto">
          <img src={`./${foto.arquivo}`} alt={foto.legenda} width={96} height={96} loading="lazy" decoding="async" />
          <div>
            <p className="forte">{de}</p>
            <p className="apoio">Foto de {foto.autor}</p>
            <div className="creditos-links">
              {foto.licencaUrl ? <Fora href={foto.licencaUrl}>{foto.licenca}</Fora> : <span className="linha apoio">{foto.licenca}</span>}
              <Fora href={foto.origem}>Ver a original</Fora>
            </div>
          </div>
        </li>
      ))}
    </ul>
  </Secao>
);

export default function Creditos() {
  return (
    <main className="tela creditos">
      <Cabecalho titulo="Créditos e fontes" padrao="ajustes" />
      <p className="creditos-aviso">Este app não substitui médico, nutricionista nem professor de educação física.</p>
      <p className="apoio">Sentiu dor, tontura ou falta de ar? Pare e procure ajuda. Tem doença, lesão ou toma remédio? Converse com um profissional antes de seguir o treino ou a dieta.</p>

      <Secao titulo="Corpo em 3D">
        <p className="apoio">O atleta parte do pacote Human Base Meshes, do Blender Studio, em domínio público. A partir dele, o app refez músculos, roupa, tênis, cabelo e mãos. Os aparelhos em 3D foram desenhados para o app.</p>
        <div className="creditos-links">
          <Fora href="https://creativecommons.org/publicdomain/zero/1.0/">CC0 1.0</Fora>
          <Fora href="https://www.blender.org/download/demo-files/">Ver o original</Fora>
        </div>
      </Secao>

      <Secao titulo="Valores dos alimentos">
        <p className="apoio">
          {daTaco} dos {ALIMENTOS.length} alimentos usam a Tabela Brasileira de Composição de Alimentos (TACO), 4ª edição, UNICAMP, 2011. Os outros {ALIMENTOS.length - daTaco} usam o FoodData Central, do Departamento de Agricultura dos Estados Unidos. As medidas caseiras vêm da tabela do IBGE (POF 2008-2009), do ovo grande do FoodData Central e das porções de rótulo da Anvisa.
        </p>
        <Abrir nome="Ver a fonte de cada alimento">
          <ul className="lista">
            {ALIMENTOS.map((a) => (
              <li key={a.id} className="creditos-fonte">
                <span>{a.nome}</span>
                <span>{a.fonte.replace('nº ', 'nº\u00a0')}</span>
              </li>
            ))}
          </ul>
        </Abrir>
        <div className="creditos-links">
          <Fora href="https://fdc.nal.usda.gov/">Abrir o FoodData Central</Fora>
        </div>
      </Secao>

      <Secao titulo="Níveis de força">
        <p className="apoio">Os níveis comparam você com quem registra cargas no site Strength Level, consultado em 23/12/2026, na tabela de um homem de 70 kg e ajustados ao seu peso. São uma referência, não uma avaliação. Os nomes dos níveis são do app.</p>
        <div className="creditos-links">
          <Fora href="https://strengthlevel.com/strength-standards">Abrir as tabelas</Fora>
        </div>
      </Secao>

      <Secao titulo="Letra">
        <p className="apoio">Archivo, de The Archivo Project Authors, sob a SIL Open Font License 1.1.</p>
        <Abrir nome="Ler a licença">
          <p className="miudo creditos-licenca" lang="en">
            {licencaLetra.trim()}
          </p>
        </Abrir>
        <div className="creditos-links">
          <Fora href="https://github.com/Omnibus-Type/Archivo">Projeto da letra</Fora>
        </div>
      </Secao>

      <Secao titulo="Código">
        <p className="apoio">O app usa bibliotecas de código aberto, como React, Three.js e Dexie.</p>
        <div className="creditos-links">
          <Fora href="./licencas.txt">Ler as licenças</Fora>
        </div>
      </Secao>

      <Secao titulo="Fotos">
        <p className="numero creditos-total">
          {TODAS.length}
          <small>
            fotos de {AUTORES} autores
          </small>
        </p>
        <p className="apoio">{NOTA_FOTOS} Elas mostram exemplos de aparelhos e de execução, não a sua academia.</p>
      </Secao>
      <Lista titulo="Aparelhos" itens={EQUIPAMENTO} />
      <Lista titulo="Exercícios" itens={EXERCICIO} />
    </main>
  );
}
