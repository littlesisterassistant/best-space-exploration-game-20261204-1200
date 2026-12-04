// main.ts — Starlight Salvage hand-in program (Node 22, standard library only).
//
// It copies the playable game and its screenshots into the output
// directory and writes dossier.json there with make.fun's own library,
// exactly the bytes the bounty's scorer expects. Run it twice and both
// runs write the same bytes: copies are byte for byte, and the dossier
// is deterministic for a given directory.
//
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output.
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { buildDossier } from './vendor/makefun-game.ts';

const REPO_ROOT = resolve(import.meta.dirname);
const OUT_DIR = process.env.MAKEFUN_OUTPUT_DIR
  ? resolve(process.env.MAKEFUN_OUTPUT_DIR)
  : '/output';

const DOSSIER_CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyEntry(name: string): void {
  const src = join(REPO_ROOT, name);
  if (!existsSync(src)) {
    throw new Error('main.ts: missing ' + name + ' in the repository');
  }
  cpSync(src, join(OUT_DIR, name), { recursive: true });
}

function main(): void {
  mkdirSync(OUT_DIR, { recursive: true });
  // A stale output must never leak into a fresh hand-in.
  for (const name of ['game', 'screenshots', 'dossier.json']) {
    const target = join(OUT_DIR, name);
    if (existsSync(target)) rmSync(target, { recursive: true, force: true });
  }
  copyEntry('game');
  copyEntry('screenshots');
  const dossier = buildDossier(OUT_DIR, DOSSIER_CAPS);
  const dossierPath = join(OUT_DIR, 'dossier.json');
  writeFileSync(dossierPath, dossier);
  // Prove the hand-in on disk is exactly what the library wrote.
  const written = readFileSync(dossierPath);
  if (!written.equals(dossier)) {
    throw new Error('main.ts: dossier.json did not round-trip byte for byte');
  }
  console.log('Starlight Salvage handed in: game/ + screenshots/ + dossier.json (' + dossier.length + ' bytes) in ' + OUT_DIR);
}

main();
