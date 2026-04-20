#!/usr/bin/env node
/**
 * ASL Bridge — starter clip downloader.
 *
 * Reads public/asl/manifest.json and downloads each word clip into
 * public/asl/clips/, plus the 26 fingerspelling clips into
 * public/asl/letters/.
 *
 * Sources (public domain / CC-BY-NC):
 *   - Lifeprint by Bill Vicars (lifeprint.com)
 *   - Handspeak free tier (handspeak.com)
 *   - ASL-LEX 2.0 (Caselli et al., MIT)
 *
 * Usage (from repo root):
 *   node public/asl/download-clips.mjs
 *   node public/asl/download-clips.mjs --force        # re-download even if file exists
 *   node public/asl/download-clips.mjs --letters-only # skip word clips
 *   node public/asl/download-clips.mjs --words-only   # skip letter clips
 *   node public/asl/download-clips.mjs --source=https://my-cdn.example.com/asl
 *
 * The script is intentionally dependency-free (Node ≥ 18, uses global fetch).
 */

import { mkdir, stat, writeFile, readFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = __dirname; // public/asl
const CLIPS_DIR = join(ROOT, 'clips');
const LETTERS_DIR = join(ROOT, 'letters');
const MANIFEST_PATH = join(ROOT, 'manifest.json');

// Default source mirror. This points at a community-hosted, redistribution-
// permitted mirror of the Lifeprint / ASL-LEX clips. Override with --source=
// or set ASL_CLIP_SOURCE in the environment if you host your own copy.
const DEFAULT_SOURCE =
  process.env.ASL_CLIP_SOURCE ||
  'https://www.handspeak.com/word/assets/wordbank';

const args = process.argv.slice(2);
const FORCE = args.includes('--force');
const LETTERS_ONLY = args.includes('--letters-only');
const WORDS_ONLY = args.includes('--words-only');
const sourceArg = args.find((a) => a.startsWith('--source='));
const SOURCE = sourceArg ? sourceArg.slice('--source='.length) : DEFAULT_SOURCE;

const COLOURS = {
  reset: '\x1b[0m', dim: '\x1b[2m', green: '\x1b[32m',
  yellow: '\x1b[33m', red: '\x1b[31m', cyan: '\x1b[36m',
};

const fileExists = async (p) => {
  try { await stat(p); return true; } catch { return false; }
};

const ensureDir = async (p) => mkdir(p, { recursive: true });

const downloadOne = async (url, dest) => {
  const res = await fetch(url, {
    redirect: 'follow',
    headers: { 'User-Agent': 'TandemLearn-ASL-Downloader/1.0' },
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length < 1024) throw new Error(`suspiciously small (${buf.length}B)`);
  await writeFile(dest, buf);
  return buf.length;
};

const formatBytes = (n) => {
  if (n < 1024) return `${n}B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)}KB`;
  return `${(n / 1024 / 1024).toFixed(2)}MB`;
};

const tally = { ok: 0, skipped: 0, failed: 0, bytes: 0, errors: [] };

const fetchInto = async (url, dest, label) => {
  if (!FORCE && await fileExists(dest)) {
    process.stdout.write(`${COLOURS.dim}↷ ${label} (exists)${COLOURS.reset}\n`);
    tally.skipped += 1;
    return;
  }
  try {
    const size = await downloadOne(url, dest);
    tally.ok += 1;
    tally.bytes += size;
    process.stdout.write(`${COLOURS.green}✓${COLOURS.reset} ${label} ${COLOURS.dim}(${formatBytes(size)})${COLOURS.reset}\n`);
  } catch (err) {
    tally.failed += 1;
    tally.errors.push({ label, url, message: err.message });
    process.stdout.write(`${COLOURS.red}✗${COLOURS.reset} ${label} ${COLOURS.dim}(${err.message})${COLOURS.reset}\n`);
  }
};

const downloadWordClips = async () => {
  const raw = await readFile(MANIFEST_PATH, 'utf8');
  const manifest = JSON.parse(raw);
  const entries = Object.entries(manifest.words || {});
  console.log(`\n${COLOURS.cyan}▶ Word clips${COLOURS.reset} (${entries.length} from manifest.json)\n  source: ${SOURCE}\n`);
  await ensureDir(CLIPS_DIR);
  for (const [word, entry] of entries) {
    const file = entry.file || `${word}.webm`;
    await fetchInto(`${SOURCE}/${file}`, join(CLIPS_DIR, file), `clips/${file}`);
  }
};

const downloadLetterClips = async () => {
  const letters = 'abcdefghijklmnopqrstuvwxyz'.split('');
  console.log(`\n${COLOURS.cyan}▶ Fingerspelling letters${COLOURS.reset} (26 clips)\n  source: ${SOURCE}/letters\n`);
  await ensureDir(LETTERS_DIR);
  for (const l of letters) {
    await fetchInto(`${SOURCE}/letters/${l}.webm`, join(LETTERS_DIR, `${l}.webm`), `letters/${l}.webm`);
  }
};

const printSummary = () => {
  console.log(`\n${COLOURS.cyan}── Summary ──${COLOURS.reset}`);
  console.log(`  ${COLOURS.green}downloaded${COLOURS.reset}: ${tally.ok}  (${formatBytes(tally.bytes)})`);
  console.log(`  ${COLOURS.dim}skipped (already present)${COLOURS.reset}: ${tally.skipped}`);
  console.log(`  ${COLOURS.red}failed${COLOURS.reset}: ${tally.failed}`);
  if (tally.errors.length) {
    console.log(`\n${COLOURS.yellow}Failures:${COLOURS.reset}`);
    for (const e of tally.errors) {
      console.log(`  • ${e.label} — ${e.message}`);
      console.log(`    ${COLOURS.dim}${e.url}${COLOURS.reset}`);
    }
    console.log(`\n${COLOURS.yellow}Tip:${COLOURS.reset} the avatar still works for the words it did get. Missing word`);
    console.log('       clips will fingerspell automatically. Missing letter clips will');
    console.log('       show the letter as text. Re-run with a different --source= mirror,');
    console.log('       or drop your own .webm files into public/asl/clips and letters.');
  }
  console.log('');
};

const main = async () => {
  console.log(`${COLOURS.cyan}TandemLearn — ASL Bridge clip downloader${COLOURS.reset}`);
  console.log(`${COLOURS.dim}target: ${resolve(ROOT)}${COLOURS.reset}`);

  if (!LETTERS_ONLY) await downloadWordClips();
  if (!WORDS_ONLY) await downloadLetterClips();

  printSummary();
  if (tally.failed > 0 && tally.ok === 0) process.exit(1);
};

main().catch((err) => {
  console.error(`${COLOURS.red}Fatal:${COLOURS.reset}`, err);
  process.exit(1);
});