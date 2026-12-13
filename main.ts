// TIDELEDGER hand-in program (Node 22, standard library only).
// Copies this repository's game/ and screenshots/ folders to /output
// (MAKEFUN_OUTPUT_DIR stands in outside the grader) and writes
// dossier.json with the vendored make.fun library, unchanged.
import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots')))
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  const shots = readdirSync(join(out, 'screenshots')).filter(n => !n.startsWith('.'));
  const bytes = statSync(join(out, 'dossier.json')).size;
  console.log(`TIDELEDGER: dossier.json ${bytes} bytes, ${shots.length} screenshots handed in.`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`TIDELEDGER hand-in refused: ${err.message}`);
  console.error('Check: 3-4 screenshots each <=256 KiB, game/ plain files, index.html present.');
  process.exitCode = 1;
}
