// Hearth — the household budget site's hand-in program.
//
// It does three things, in order:
//   1. works out where the finished entry goes (MAKEFUN_OUTPUT_DIR, or
//      /output when the environment says nothing);
//   2. copies the site (app/) and its screenshots (screenshots/) there;
//   3. asks the dossier library to describe what was copied, and saves that
//      description as dossier.json beside them.
//
// Node 22, standard library only. Every path is worked out from this file's
// own location, so it runs from any working directory.

import { cpSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-frontend.ts';

// The repository root is the folder this file lives in.
const repoRoot = dirname(fileURLToPath(import.meta.url));

// Where the entry goes: the environment names the grader's directory, and
// /output is the fallback the bounty itself names.
const outputRoot = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The two folders that make up the entry, copied whole.
const folders = ['app', 'screenshots'] as const;

// The caps the bounty scores against: the text the judge reads is capped at
// 160 KiB, each screenshot at 256 KiB (at most four of them), and the app
// itself at 993 files, 16 MiB, with no path longer than 1,000 bytes.
const dossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  app_max_files: 993,
  app_max_bytes: 16777216,
  app_path_max_bytes: 1000,
};

function handIn(): void {
  mkdirSync(outputRoot, { recursive: true });
  for (const folder of folders) {
    const target = join(outputRoot, folder);
    rmSync(target, { recursive: true, force: true });
    cpSync(join(repoRoot, folder), target, { recursive: true });
  }
  const dossier = buildDossier(outputRoot, dossierCaps);
  writeFileSync(join(outputRoot, 'dossier.json'), dossier);
  console.log(`handed in ${folders.join(' + ')} and dossier.json (${dossier.length} bytes) to ${outputRoot}`);
}

handIn();
