// Silat Street — entry program for the make.fun two-player fighting game bounty.
// v3 redraws both fighters with realistic muscular bodies (pecs, abs, biceps,
// shorts, gloves) after a reference photo of two muscular boxers — v2's
// shadows and punch/hit effects kept, gameplay unchanged. Copies game/ and
// screenshots/ into the output directory and writes dossier.json with
// buildDossier from ./vendor/makefun-game.ts.
// Run with: node main.ts (Node 22 runs this erasable TypeScript as-is,
// no build step, no install.) Outside the grader, MAKEFUN_OUTPUT_DIR
// stands in for /output.
import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const root = dirname(fileURLToPath(import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR || '/output';

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });

const gameSrc = join(root, 'game');
const shotsSrc = join(root, 'screenshots');
if (!existsSync(gameSrc)) throw new Error('game/: no such directory in the repository');
if (!existsSync(shotsSrc)) throw new Error('screenshots/: no such directory in the repository');

cpSync(gameSrc, join(out, 'game'), { recursive: true });
cpSync(shotsSrc, join(out, 'screenshots'), { recursive: true });

// The entry is unplayable without its page: fail loudly instead of handing
// in an output directory the grader cannot open.
if (!existsSync(join(out, 'game', 'index.html'))) {
  throw new Error('output game/index.html missing after copy');
}

const dossier = buildDossier(out, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
});
writeFileSync(join(out, 'dossier.json'), dossier);
const shots = JSON.parse(new TextDecoder().decode(dossier)).images?.length ?? 0;
if (shots !== 4) throw new Error(`expected 4 screenshots in the dossier, got ${shots}`);
console.log(`Silat Street v3: wrote ${out}/dossier.json (${dossier.length} bytes, ${shots} screenshots)`);
