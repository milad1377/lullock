// Lullock — the hand-in program (Node 22, standard library only).
//
// The game itself is plain static files under game/ (game/index.html and its
// ES modules, no library, no network request), and this program hands it in:
// it copies game/ and screenshots/ from beside this file to /output and
// writes /output/dossier.json, the summary the judge reads, with the
// vendored make.fun library (vendor/makefun-game.ts, unchanged).
//
// Serve the game locally with `node serve.ts`, then open http://localhost:8080.
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import {
  closeSync,
  cpSync,
  existsSync,
  lstatSync,
  mkdirSync,
  openSync,
  readdirSync,
  readSync,
  writeFileSync,
} from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildDossier,
  DOSSIER_MAX_BYTES,
  DOSSIER_MAX_IMAGES,
  DossierError,
  GAME_PATH_MAX_BYTES,
  INDEX_HTML_MAX_BYTES,
} from './vendor/makefun-game.ts';
import type { DossierCaps } from './vendor/makefun-game.ts';

// The gate's caps for this bounty (the dossier house's gate.json): the text
// cap shapes the dossier's bytes, the rest refuse an entry the scorer would
// refuse — more than 4 screenshots or one over 256 KiB, more than 993 files
// in game/ or 48 MiB of game files in all, or a path under game/ over 1000
// bytes. game/ shares /output's own 1000-entry cap with screenshots/ and
// dossier.json, so there is room to spare.
function gateCaps(): DossierCaps {
  return {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
    game_path_max_bytes: 1000,
  };
}

function handIn(): void {
  const here = fileURLToPath(new URL('.', import.meta.url));
  const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
  const caps = gateCaps();

  mkdirSync(out, { recursive: true });
  cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
  mkdirSync(join(out, 'screenshots'), { recursive: true });
  if (existsSync(join(here, 'screenshots'))) {
    cpSync(join(here, 'screenshots'), join(out, 'screenshots'), {
      recursive: true,
    });
  }

  try {
    writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  } catch (err) {
    if (!(err instanceof DossierError)) throw err;
    // buildDossier stops at its first refusal; print every one, each path
    // with the cap it is over, and exit 1. The grader keeps a run's output
    // from you, so a local run (above) is where you read this before you
    // submit.
    console.error(refusalReport(out, caps, err));
    process.exitCode = 1;
  }
}

// ---- dossier refusals: a local re-check of what buildDossier enforces ----

function pretty(n: number): string {
  return n.toLocaleString('en-US');
}

function isDir(path: string): boolean {
  try {
    return lstatSync(path).isDirectory();
  } catch {
    return false;
  }
}

type Entry = { rel: string; bytes: number; dir: boolean };

function walkTree(rootDir: string): { entries: Entry[]; unreadable: string[] } {
  const entries: Entry[] = [];
  const unreadable: string[] = [];
  const walk = (dir: string, rel: string): void => {
    let listing;
    try {
      listing = readdirSync(dir, { withFileTypes: true });
    } catch {
      unreadable.push(rel === '' ? '.' : rel);
      return;
    }
    for (const e of listing) {
      const childRel = rel === '' ? e.name : `${rel}/${e.name}`;
      const childPath = join(dir, e.name);
      let st;
      try {
        st = lstatSync(childPath);
      } catch {
        unreadable.push(childRel);
        continue;
      }
      if (st.isDirectory()) {
        entries.push({ rel: childRel, bytes: 0, dir: true });
        walk(childPath, childRel);
      } else if (st.isFile()) {
        entries.push({ rel: childRel, bytes: st.size, dir: false });
      } else {
        entries.push({ rel: childRel, bytes: 0, dir: false });
      }
    }
  };
  walk(rootDir, '');
  return { entries, unreadable };
}

// Every refusal buildDossier would make of the handed-in tree under `caps`,
// one line each, where buildDossier itself stops at the first: a cap
// (`dossier cap:`) with the path over it and what was measured, or another
// rule a file breaks (`dossier:`). It reads only directory listings and each
// screenshot's first 8 bytes.
function collectRefusals(dir: string, caps: DossierCaps): string[] {
  const found: string[] = [];
  const gameDir = join(dir, 'game');
  const maxEntries = caps.game_max_files;
  const maxTreeBytes = caps.game_max_bytes;
  const maxPathBytes = caps.game_path_max_bytes ?? GAME_PATH_MAX_BYTES;

  if (!isDir(gameDir)) {
    found.push('dossier: game/ is missing or not a directory');
  } else {
    const { entries, unreadable } = walkTree(gameDir);
    for (const u of unreadable) {
      found.push(`dossier: game/${u} cannot be read`);
    }
    const overlong = entries.filter(
      (e) => Buffer.byteLength(e.rel) > maxPathBytes,
    );
    for (const e of overlong.slice(0, 5)) {
      found.push(
        `dossier cap: game/${e.rel} is a path of ${pretty(Buffer.byteLength(e.rel))} bytes (max ${pretty(maxPathBytes)})`,
      );
    }
    if (overlong.length > 5) {
      found.push(
        `dossier cap: ... and ${pretty(overlong.length - 5)} more paths under game/ over ${pretty(maxPathBytes)} bytes`,
      );
    }
    if (entries.length > maxEntries) {
      found.push(
        `dossier cap: game/ has ${pretty(entries.length)} files and directories (max ${pretty(maxEntries)})`,
      );
    }
    const files = entries.filter((e) => !e.dir);
    const total = files.reduce((sum, f) => sum + f.bytes, 0);
    if (total > maxTreeBytes) {
      const largest = [...files]
        .sort((a, b) => b.bytes - a.bytes)
        .slice(0, 3)
        .map((f) => `game/${f.rel} (${pretty(f.bytes)} bytes)`);
      found.push(
        `dossier cap: game/'s files come to ${pretty(total)} bytes (max ${pretty(maxTreeBytes)}); the largest: ${largest.join(', ')}`,
      );
    }
    const index = files.find((f) => f.rel === 'index.html');
    if (entries.some((e) => e.dir && e.rel === 'index.html')) {
      found.push('dossier: game/index.html is a directory, not the page');
    } else if (index === undefined) {
      found.push('dossier: game/index.html is missing');
    } else if (index.bytes > INDEX_HTML_MAX_BYTES) {
      found.push(
        `dossier cap: game/index.html is ${pretty(index.bytes)} bytes (max ${pretty(INDEX_HTML_MAX_BYTES)})`,
      );
    }
    const links = entries.filter((e) => {
      try {
        return !lstatSync(join(gameDir, e.rel)).isFile() && !lstatSync(join(gameDir, e.rel)).isDirectory();
      } catch {
        return false;
      }
    });
    for (const l of links) {
      found.push(
        `dossier: game/${l.rel} is a symbolic link or special file (game/ holds plain files and directories only)`,
      );
    }
  }

  // screenshots/: its plain files whose names do not start with '.', in name
  // order, as buildDossier reads them.
  const shotsDir = join(dir, 'screenshots');
  const maxShots = Math.min(
    caps.screenshots?.max ?? DOSSIER_MAX_IMAGES,
    DOSSIER_MAX_IMAGES,
  );
  const maxShotBytes = Math.min(
    caps.screenshots?.max_bytes ?? DOSSIER_MAX_BYTES,
    DOSSIER_MAX_BYTES,
  );
  if (!isDir(shotsDir)) {
    found.push('dossier: screenshots/ is missing or not a directory');
  } else {
    let names: string[];
    try {
      names = readdirSync(shotsDir, { withFileTypes: true })
        .filter((e) => e.isFile() && !e.name.startsWith('.'))
        .map((e) => e.name)
        .sort();
    } catch {
      found.push('dossier: screenshots/ cannot be read');
      names = [];
    }
    if (names.length === 0) {
      found.push('dossier: screenshots/ holds no image (the first by name is the cover)');
    }
    if (names.length > maxShots) {
      found.push(
        `dossier cap: screenshots/ has ${pretty(names.length)} files (max ${pretty(maxShots)}): ${names.join(', ')}`,
      );
    }
    const pngMagic = Buffer.from([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
    ]);
    for (const name of names) {
      const path = join(shotsDir, name);
      if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) {
        found.push(
          `dossier: screenshots/${name}: a name is letters, digits and . _ -, 1 to 128 characters, not starting with . or -`,
        );
      }
      const bytes = lstatSync(path).size;
      if (bytes > maxShotBytes) {
        found.push(
          `dossier cap: screenshots/${name} is ${pretty(bytes)} bytes (max ${pretty(maxShotBytes)})`,
        );
      }
      const head = Buffer.alloc(8);
      const fd = openSync(path, 'r');
      try {
        readSync(fd, head, 0, 8, 0);
      } finally {
        closeSync(fd);
      }
      const isPng = head.equals(pngMagic);
      const isJpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
      if (!isPng && !isJpeg) {
        found.push(
          `dossier: screenshots/${name} is neither a PNG nor a JPEG`,
        );
      }
    }
  }
  return found;
}

// What main.ts prints on stderr when buildDossier refuses: every refusal
// collectRefusals finds, then buildDossier's own words.
function refusalReport(dir: string, caps: DossierCaps, err: Error): string {
  let found: string[] = [];
  try {
    found = collectRefusals(dir, caps);
  } catch {
    // A file that went away mid-walk: buildDossier's own words below still
    // name what it refused.
  }
  if (found.length === 0) {
    return `main.ts: no dossier.json written: ${err.message}`;
  }
  return [
    `main.ts: no dossier.json written: buildDossier refuses this entry (${found.length === 1 ? '1 reason' : `${found.length} reasons`}):`,
    ...found.map((line) => `  ${line}`),
    `(buildDossier stopped at the first it met: ${err.message})`,
  ].join('\n');
}

handIn();
