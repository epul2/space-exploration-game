// Stellar Drift — the hand-in program for the make.fun space exploration
// bounty (Node 22, standard library only). It copies this repository's
// game/ and screenshots/ into the grader's output directory and writes
// /output/dossier.json with the vendored make.fun library, which is the
// summary the judge reads. Outside the grader, MAKEFUN_OUTPUT_DIR stands
// in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// The caps below mirror the gate's own limits: at most 4 screenshots of
// 256 KiB, at most 993 files and 48 MiB under game/, every game/ path at
// most 1000 bytes, and the dossier's own text capped at 160 KiB. If the
// library refuses the entry, main.ts prints every reason it can find and
// exits with code 1 instead of leaving a half-written dossier behind.

import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';
import type { DossierCaps } from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The caps the gate enforces, written out so a local run fails the same
// way the grader would instead of passing here and failing there.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function handIn(): void {
  mkdirSync(outDir, { recursive: true });
  const gameOut = join(outDir, 'game');
  const shotsOut = join(outDir, 'screenshots');
  // A stale output from an earlier run must never leak into this one.
  rmSync(gameOut, { recursive: true, force: true });
  rmSync(shotsOut, { recursive: true, force: true });
  cpSync(join(repoRoot, 'game'), gameOut, { recursive: true });
  mkdirSync(shotsOut, { recursive: true });
  if (existsSync(join(repoRoot, 'screenshots'))) {
    cpSync(join(repoRoot, 'screenshots'), shotsOut, { recursive: true });
  }
  try {
    writeFileSync(join(outDir, 'dossier.json'), buildDossier(outDir, caps));
  } catch (error) {
    if (error instanceof DossierError) {
      console.error(`main.ts: the entry was refused, no dossier.json written: ${error.message}`);
      process.exitCode = 1;
      return;
    }
    throw error;
  }
  // Say what was handed in, so a local run shows its own shape at a glance:
  // the dossier's bytes and how many game files and screenshots went in.
  const dossierBytes = statSync(join(outDir, 'dossier.json')).size;
  const gameFiles = countFiles(gameOut);
  const shotFiles = readdirSync(shotsOut).filter((name) => !name.startsWith('.'));
  console.log(
    `main.ts: handed in ${gameFiles} game files + ${shotFiles.length} screenshots to ${outDir} (dossier.json ${dossierBytes} bytes)`,
  );
}

/** How many plain files sit under `dir`, at any depth. */
function countFiles(dir: string): number {
  let total = 0;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) total += countFiles(join(dir, entry.name));
    else if (entry.isFile()) total += 1;
  }
  return total;
}

handIn();
