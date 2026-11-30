// Silat Street — entry program for the make.fun two-player fighting game bounty.
// v9: fifth fighter Dewi, a second special per fighter, fourth arena Candi,
// CPU difficulty (easy/normal/hard) and victory poses; v8's air attacks,
// parry and throw, Pantai, arcade ladder, crowd excitement and bigger
// FIGHT! banner; v7's Garuda, Pasar Malam and combo counter; v6's Srikandi,
// deterministic CPU and match-point callouts; v5's full anime bodies, v4's
// ring and the run fix kept, gameplay unchanged except the new moves and
// the arcade mode.
// Run with: node main.ts (Node 22 runs this erasable TypeScript as-is,
// no build step, no install.) Outside the grader, MAKEFUN_OUTPUT_DIR
// stands in for /output.
//
// v4 fix (found by reproducing the grader's run with Node 22.23.4 as user nobody):
// never remove the output directory itself. The grader runs as user 65534, who can write
// inside /output but cannot remove /output — removing it needs write permission on /,
// which it does not have — so rmSync(out) throws EPERM and the run exits 1. That is why
// v2 and v3 both failed run_completes. Clear the directory's CONTENTS only.
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const root = dirname(fileURLToPath(import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR || '/output';

mkdirSync(out, { recursive: true });
for (const entry of readdirSync(out)) rmSync(join(out, entry), { recursive: true, force: true });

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
console.log(`Silat Street v9: wrote ${out}/dossier.json (${dossier.length} bytes, ${shots} screenshots)`);
