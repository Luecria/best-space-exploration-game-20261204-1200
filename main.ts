import { cpSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';
const root = dirname(fileURLToPath(import.meta.url));
const output = resolve(process.env.MAKEFUN_OUTPUT_DIR || '/output');
try {
  mkdirSync(output, { recursive: true });
  for (const folder of ['game', 'screenshots']) if (resolve(root, folder) !== resolve(output, folder)) cpSync(join(root, folder), join(output, folder), { recursive: true });
  const dossier = buildDossier(output, { text_max_bytes: 163840, screenshots: { max: 4, max_bytes: 262144 }, game_max_files: 993, game_max_bytes: 50331648, game_path_max_bytes: 1000 });
  writeFileSync(join(output, 'dossier.json'), dossier);
  console.log(`Starlight Surveyor packaged: ${Buffer.byteLength(dossier)} dossier bytes.`);
} catch (error) { if (error instanceof DossierError) { console.error(error.message); process.exit(1); } throw error; }
