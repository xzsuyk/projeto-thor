/** Junta as licenças das bibliotecas que vão dentro do app em public/licencas.txt. Uso: node scripts/licencas.ts */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';

const PACOTES = ['react', 'react-dom', 'scheduler', 'three', '@react-three/fiber', 'zustand', 'dexie', 'dexie-react-hooks', 'workbox-window', '@fontsource-variable/archivo'];
/** O pacote não traz o arquivo da licença: o texto vem do repositório dele. */
const FALTAM: Record<string, string> = {
  '@react-three/fiber': readFileSync('node_modules/zustand/LICENSE', 'utf8').replace(/Copyright \(c\).*/, 'Copyright (c) 2019-2025 Poimandres'),
};
const partes = PACOTES.map((nome) => {
  const pasta = `node_modules/${nome}`;
  const { version, license } = JSON.parse(readFileSync(`${pasta}/package.json`, 'utf8')) as { version: string; license: string };
  const textos = ['LICENSE', 'NOTICE'].filter((a) => existsSync(`${pasta}/${a}`)).map((a) => readFileSync(`${pasta}/${a}`, 'utf8').trim());
  const texto = textos.length ? textos.join('\n\n') : FALTAM[nome];
  if (!texto) throw new Error(`${nome} está sem o texto da licença.`);
  return `${nome} ${version} (${license})\n${'='.repeat(60)}\n\n${texto}`;
});
writeFileSync('public/licencas.txt', `Bibliotecas usadas no Projeto Thor\n\n${partes.join('\n\n\n')}\n`);
console.log(`${PACOTES.length} licenças em public/licencas.txt`);
