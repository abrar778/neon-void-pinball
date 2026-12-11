// Entry point: copy the game and its screenshots to /output and write the dossier.
import { mkdirSync, cpSync, writeFileSync } from 'node:fs';
import { buildDossier } from './vendor/makefun-game.ts';

const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
mkdirSync(out, { recursive: true });
cpSync('game', `${out}/game`, { recursive: true });
cpSync('screenshots', `${out}/screenshots`, { recursive: true });
writeFileSync(`${out}/dossier.json`, buildDossier());
