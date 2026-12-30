# Contratos entre as partes do app

Regras gerais

- TypeScript estrito. `erasableSyntaxOnly` está ligado: nada de `enum`, `namespace` ou `constructor(private x)`.
- Imports de tipo usam `import type`. Imports relativos levam a extensão (`./datas.ts`), porque o Node roda parte destes arquivos direto.
- Texto que aparece na tela: português do Brasil, "você", frases curtas e completas, sem gíria e sem anglicismo que tenha palavra comum em português.
- Nada de nome de máquina que a academia "tem": o app não sabe. O usuário marca.
- Módulos de `src/logica` são funções puras: recebem dados, devolvem dados, não leem banco, relógio nem `window`. Quem precisa de "hoje" recebe `hoje: DataISO`.
- Tipos em `src/dominio/tipos.ts`, ids em `src/dominio/ids.ts`, plano em `src/dados/treinos.ts`.

## src/logica/datas.ts

```ts
hojeISO(agora?: Date): DataISO            // data local, não UTC
somarDias(data: DataISO, dias: number): DataISO
diasEntre(de: DataISO, ate: DataISO): number
diaSemana(data: DataISO): 0 | 1 | 2 | 3 | 4 | 5 | 6
inicioSemana(data: DataISO): DataISO       // segunda-feira
formatarData(data: DataISO, estilo: 'dia-mes' | 'curta' | 'longa' | 'mes-ano'): string
NOMES_DIA: string[]                         // 'Domingo'…
NOMES_DIA_CURTO: string[]                   // 'Dom'…
```

## src/logica/progressao.ts

```ts
menorSubida(ex: Exercicio, inc: Incrementos): number
// barra = 2 × menorAnilha; halter, maquina, polia = passo de cada um; peso-corporal = menorAnilha; porExercicio vence tudo.

interface SessaoAnterior { data: DataISO; series: Serie[] }      // só séries de trabalho, em ordem
interface Sugestao {
  tipo: 'primeira-vez' | 'subir' | 'manter' | 'baixar';
  carga: number | null;
  subida: number;                 // kg somados em relação ao treino anterior (0 quando não sobe)
  motivo: string;                 // frase pronta para a tela
  series: { carga: number | null; reps: number | null }[];   // preenchimento inicial, uma por série do plano
}
sugerirCarga(p: { item: ItemTreino; exercicio: Exercicio; historico: SessaoAnterior[]; incrementos: Incrementos }): Sugestao
aquecimento(p: { exercicio: Exercicio; carga: number; barraKg: number; incrementos: Incrementos }): { carga: number; reps: number }[]
// 2 ou 3 séries leves para exercício pesado; [] para isolado e carga desconhecida
primeiroPesado(treino: Treino, exercicioFeito: (item: ItemTreino) => Exercicio): number | null   // índice do item, contando as trocas
sugerirTroca(p: {
  item: ItemTreino; exercicio: Exercicio; historico: SessaoAnterior[];
  historicoDoOutro?: SessaoAnterior[];   // o outro lado da troca: graviton para quem está na barra, barra para quem está no graviton
  pesoCorporal?: number | null;
}): { para: ExercicioId; motivo: string } | null
```

Regras: bateu o teto da faixa em TODAS as séries do plano, na mesma carga → sobe a menor carga disponível e as repetições voltam ao piso. Sem teto (barra fixa): todas as séries com 10 ou mais → soma a menor carga; o piso de 5 vale só para a primeira série, porque cair no fim é normal. Primeira série da barra fixa abaixo de 5, sem carga extra → a frase aponta o graviton. Tempo (prancha): 60 s em todas → sugere a menor anilha nas costas. Abaixo do piso em metade ou mais das séries por dois treinos seguidos → sugere baixar cerca de 5 a 10%, arredondado para um peso que existe. Cargas mistas: usa a carga da maioria e explica. Séries feitas a menos que o plano → não sobe.

Aquecimento: o plano pede séries leves só antes do primeiro exercício pesado. A tela acha o item com `primeiroPesado` e pede as séries com `aquecimento`. Barra: vazia x10, cerca de 50% x6, cerca de 75% x3. Outros: cerca de 50% x10 e 75% x5. Com pouca carga são 2 séries, e o mesmo peso pode se repetir.

Troca sugerida: usa `item.opcoes` com `seMenosDe`. Menos de 5 na primeira série da barra fixa, sem carga extra → graviton. No graviton, 8 ou mais em todas as séries do plano com até 10 kg de ajuda (peso do corpo menos a carga anotada) → voltar à barra fixa. Passe `historicoDoOutro` para um resultado velho não desfazer a troca recém-feita.

## src/logica/anilhas.ts

```ts
montarBarra(p: { total: number; barra: number; anilhas: number[] }): { porLado: number[]; montado: number; sobra: number }
```

## src/logica/desempenho.ts

```ts
estimar1RM(carga: number, reps: number, reserva?: number | null): number | null   // Epley com reserva; null acima de 15 reps efetivas ou carga 0
interface PontoForca { data: DataISO; e1rm: number; carga: number; reps: number; volume: number }
pontosDeForca(series: Serie[]): PontoForca[]              // melhor série por dia, em ordem de data
tendenciaForca(pontos: PontoForca[]): { kgPorSemana: number; percentualPorSemana: number; confianca: 'baixa' | 'media' | 'boa' } | null
projetarForca(pontos: PontoForca[], semanas: number): { semana: number; valor: number; min: number; max: number }[]   // ganho desacelera; nunca projeta mais de 2,5% por semana
volumeSemanal(series: Serie[], exercicios: Record<ExercicioId, Exercicio>, semana: DataISO): Partial<Record<MusculoId, number>>  // primário 1 série, secundário 0,5
volumePorGrupo(volume): Record<GrupoMuscular, number>
FAIXA_VOLUME: Record<GrupoMuscular, { min: number; max: number }>
nivelDeForca(ex: ExercicioId, e1rm: number, pesoCorporal: number): NivelForca | null
interface NivelForca { indice: 0|1|2|3|4|5; nome: string; proximo: { nome: string; kg: number } | null; fracao: number }
// nomes: Recruta, Aprendiz, Guerreiro, Berserker, Einherjar, Digno do Mjölnir
recordes(series: Serie[], anteriores: Serie[]): { exercicio: ExercicioId; tipo: 'carga' | 'reps' | '1rm'; valor: number; antes: number }[]
estimarDuracao(treino: Treino, exercicios, descansos): number    // minutos; séries leves só no primeiro pesado
indiceThor(p: { hoje; sessoes; series; pesos; dias; prefs }): { total: number | null; partes: { id: string; nome: string; valor: number | null; peso: number; detalhe: string }[] }
```

`indiceThor`: constância 35, força 30, peso no ritmo 20, alimentação 15. Parte sem dado fica `null` e o peso dela é redistribuído. Cada `detalhe` explica a conta em uma frase.

## src/logica/peso.ts

```ts
mediasSemanais(pesos: RegistroPeso[]): { semana: DataISO; media: number; pesagens: number }[]
avaliarPeso(p: { pesos: RegistroPeso[]; ajustes: AjusteCaloria[]; perfil: Perfil; hoje: DataISO }): AvaliacaoPeso
interface AvaliacaoPeso {
  situacao: 'sem-dados' | 'parado' | 'lento' | 'no-ritmo' | 'rapido' | 'muito-rapido' | 'na-meta';
  ritmo: number | null;            // kg por semana
  sugestao: 200 | -150 | null;
  titulo: string; mensagem: string; confianca: 'baixa' | 'boa';
}
projetarMeta(p: { pesos; perfil; hoje }): { ritmoAtual: number | null; chegadaMin: DataISO | null; chegadaMax: DataISO | null; faixa: { semana: number; min: number; max: number }[] }
```

Janelas móveis de 7 dias terminando hoje. Parado = ganho de até 0,15 kg em 2 semanas (inclui perda) → +200. Mais de 0,5 kg em cada uma das 3 últimas semanas → −150. Depois de uma resposta, espera 14 dias (+200) ou 21 dias (−150). Acima de `metaMax` não sugere +200. Basta 1 pesagem por janela, mas com menos de 3 a confiança é baixa e a mensagem diz isso.

## src/logica/nutricao.ts, src/dados/alimentos.ts, src/dados/cardapio.ts

```ts
ALIMENTOS: Alimento[]; alimentoPorId(id): Alimento
CARDAPIO_PADRAO: Refeicao[]
valores(a: Alimento, quantidade: number): Totais
somar(itens: ItemRefeicao[]): Totais
totaisDoDia(dia: DiaAlimentar): { feito: Totais; previsto: Totais }     // previsto = feito + o que falta marcar
equivalente(de: Alimento, quantidade: number, para: Alimento): number   // mesma kcal ou mesma proteína; arredonda para medida prática
opcoesDeTroca(a: Alimento): Alimento[]
descreverQuantidade(a: Alimento, quantidade: number): string            // '2 unidades (100 g)', '200 ml', '1 colher de sopa'
avaliarWhey(dia: DiaAlimentar): { precisa: boolean; falta: number; gramas: number; mensagem: string }
criarDia(data: DataISO, prefs: Preferencias): DiaAlimentar
AJUSTES_PRONTOS: { delta: 200 | -150; nome: string; mudancas: { refeicao: RefeicaoId; alimento: string; delta: number }[] }[]
listaDeCompras(cardapio: Refeicao[], dias: number): { alimento: string; nome: string; quantidade: number; unidade: 'g' | 'ml' | 'un'; texto: string }[]
```

## src/banco

```ts
// db.ts
banco: BancoThor                          // Dexie: sessoes, series, pesos, dias, fotos, config (chaves 'preferencias', só o que mudou, e 'inicio')
PREFERENCIAS_PADRAO: Preferencias
// consultas.ts
lerPreferencias(): Promise<Preferencias>                                   // grava o dia de início na primeira vez
consultarPreferencias(): Promise<Preferencias>                             // só lê: use dentro de consulta observada
salvarPreferencias(p: Partial<Preferencias> | ((atual: Preferencias) => Partial<Preferencias>)): Promise<void>
// para mexer em parte de um mapa (equipamentos, trocas, descansos), passe a função. Meta e cardápio novos já valem para hoje.
iniciarSessao(treino: TreinoId, data: DataISO): Promise<Sessao>; sessaoAberta(): Promise<Sessao | undefined>
concluirSessao(id: string, notas?: string): Promise<void>; descartarSessao(id: string): Promise<void>
registrarSerie(s: Omit<Serie, 'id' | 'feitaEm'>): Promise<Serie>            // use o retorno: a ordem pode mudar se o número já existia, e a data é a do treino
atualizarSerie(id, { exercicio?, carga?, reps?, reserva?, aquecimento? }); apagarSerie(id)   // apagar renumera as seguintes
historicoDoExercicio(ex: ExercicioId, antesDaSessao?: string): Promise<SessaoAnterior[]>   // mais recente primeiro
registrarPeso(data, kg); apagarPeso(data)
diaAlimentar(data: DataISO): Promise<DiaAlimentar>                         // cria se não existe
marcarItem(data, chave, feito); marcarRefeicao(data, refeicao, feito); trocarItem(data, chave, novo, sempre: boolean); marcarCreatina(data, g)
mudarQuantidade(data, chave, quantidade, sempre = false); adicionarExtra(data, refeicao, item): Promise<string>; removerExtra(data, chave)
responderAjuste(delta, resposta, data, mudancas?)
guardarFoto(arquivo: File, angulo, data): Promise<FotoProgresso>; apagarFoto(id)   // só no navegador
pedirArmazenamentoFixo(): Promise<boolean>
// validar.ts: confere tudo que entra no banco. Os erros têm mensagem pronta para a tela.
// backup.ts
exportarBackup(op: { fotos: boolean }): Promise<Blob>
importarBackup(arquivo: Blob, modo: 'substituir' | 'mesclar'): Promise<{ sessoes: number; series: number; pesos: number; dias: number; fotos: number }>
```

Importar confere o arquivo inteiro e só então grava, em uma transação: arquivo ruim não muda nada. `substituir` com arquivo sem fotos mantém as fotos do aparelho. `mesclar` fica com o que já existe e soma o que falta. Treino aberto no arquivo entra encerrado na última série.

Função passada para `banco.transaction` precisa ser `async`, ou o Dexie fecha a transação antes da hora.

## src/nucleo/ganchos.ts

Ganchos React sobre `useLiveQuery`: `usePreferencias()`, `useSessaoAberta()`, `useSeriesDaSessao(id)`, `useHistorico(ex, antesDaSessao?)`, `usePesos()`, `useDia(data)`, `useDias()`, `useSeries()`, `useSessoes()`, `useFotos()`. Devolvem `undefined` só enquanto carregam. `useSessaoAberta` devolve `null` quando não há treino aberto.

`useDia` cria o dia se ele não existe; `useDias` só lê os que existem (gráficos e Índice Thor). Listas vêm da mais antiga para a mais nova, menos `useHistorico`.

`useHoje(): DataISO` vira sozinho à meia-noite e quando o app volta ao primeiro plano.

## src/dados/exercicios, src/dados/equipamentos.ts, src/dados/fotos.ts

```ts
EXERCICIOS: Record<ExercicioId, Exercicio>
EQUIPAMENTOS: Record<EquipamentoId, Equipamento>
FOTOS_EQUIPAMENTOS: Partial<Record<EquipamentoId, Foto[]>>
FOTOS_EXERCICIOS: Partial<Record<ExercicioId, Foto[]>>
```
