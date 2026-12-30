/**
 * Monta o app e publica a pasta dist no GitHub Pages (ramo gh-pages, sempre com um commit só).
 * Uso: npm run publicar
 */
import { execFileSync, execSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const ler = (...a: string[]): string => execFileSync('git', a, { encoding: 'utf8' }).trim();
const [origem, nome, email] = [ler('remote', 'get-url', 'origin'), ler('config', 'user.name'), ler('config', 'user.email')];

execSync('npm run build', { stdio: 'inherit' });
// Sem este arquivo o GitHub processa a pasta com o Jekyll.
writeFileSync('dist/.nojekyll', '');

const pasta = mkdtempSync(join(tmpdir(), 'thor-pages-'));
const git = (...a: string[]): void =>
  void execFileSync('git', ['-c', 'core.autocrlf=false', '-c', `user.name=${nome}`, '-c', `user.email=${email}`, ...a], {
    stdio: 'inherit',
    env: { ...process.env, GIT_DIR: join(pasta, '.git'), GIT_WORK_TREE: resolve('dist') },
  });
try {
  git('init', '-q', '-b', 'gh-pages');
  git('add', '-A');
  git('commit', '-q', '-m', 'Publica o app');
  git('push', '--force', origem, 'gh-pages');
} finally {
  rmSync(pasta, { recursive: true, force: true });
}
