/**
 * ASL Player — queue manager for the ASL Bridge sign provider.
 *
 * Takes an ordered stream of words and plays:
 *   - /asl/clips/{file} when the word exists in the manifest dictionary
 *   - /asl/letters/{a..z}.webm fingerspelled fallback when it doesn't
 *
 * Designed for back-to-back playback into a single shared <video> element
 * owned by SignLanguageAslAvatar. Subscribers receive lifecycle events so the
 * UI can render captions and a [fingerspelled] badge.
 */

export type AslClipKind = 'word' | 'letter';

export interface AslPlaybackEvent {
  kind: AslClipKind;
  word: string;          // the originating English word
  token: string;         // either the word (for kind='word') or the single letter being signed
  src: string;           // resolved video URL
  fingerspelled: boolean;
  index: number;         // position within the originating word (0 for whole-word clips, 0..n-1 for letters)
  totalInWord: number;   // total tokens for this word (1 for whole-word, length for fingerspelled)
  source?: string;       // attribution: provider of the clip (e.g. Lifeprint)
  license?: string;      // attribution: license terms (e.g. CC-BY-NC)
}

type Listener = (e: AslPlaybackEvent | null) => void;

interface ManifestEntry {
  file: string;
  durationMs?: number;
  source?: string;
  license?: string;
}

interface Manifest {
  version: number;
  defaultDurationMs?: number;
  attribution?: string;
  words: Record<string, ManifestEntry>;
}

const LETTER_DURATION_MS = 380;
const DEFAULT_WORD_DURATION_MS = 1000;

const DATA_SAVER_KEY = 'tandem-data-saver';

/** Default attribution applied to fingerspelled letter clips when not in the manifest. */
const LETTER_DEFAULT_SOURCE = 'ASL alphabet (public-domain)';
const LETTER_DEFAULT_LICENSE = 'Public Domain';

let manifest: Manifest | null = null;
let manifestLoading: Promise<Manifest | null> | null = null;

const queue: AslPlaybackEvent[] = [];
let isPlaying = false;
let currentTimer: ReturnType<typeof setTimeout> | null = null;
const listeners = new Set<Listener>();

const getClipBaseUrl = (): string => {
  const fromEnv = (import.meta as ImportMeta & { env?: Record<string, string> }).env?.VITE_ASL_CLIP_BASE_URL;
  return (fromEnv && fromEnv.trim()) || '/asl/clips';
};

const getLetterBaseUrl = (): string => '/asl/letters';

export const loadAslManifest = async (): Promise<Manifest | null> => {
  if (manifest) return manifest;
  if (manifestLoading) return manifestLoading;
  manifestLoading = fetch('/asl/manifest.json', { cache: 'force-cache' })
    .then((r) => (r.ok ? r.json() : null))
    .then((m: Manifest | null) => {
      manifest = m;
      return m;
    })
    .catch((err) => {
      console.warn('[ASL] Failed to load manifest, fingerspell-only mode', err);
      manifest = { version: 0, words: {} };
      return manifest;
    });
  return manifestLoading;
};

const normalise = (raw: string) => raw.toLowerCase().replace(/[^a-z']/g, '');

const isDataSaverEnabled = (): boolean => {
  if (typeof window === 'undefined') return false;
  return localStorage.getItem(DATA_SAVER_KEY) === 'true';
};

const buildEventsForWord = (rawWord: string): AslPlaybackEvent[] => {
  const word = normalise(rawWord);
  if (!word) return [];

  // Data-Saver mode: skip word clips, always fingerspell from pre-cached letters
  if (isDataSaverEnabled()) {
    const letters = word.replace(/'/g, '').split('');
    return letters.map((letter, i) => ({
      kind: 'letter' as const,
      word,
      token: letter,
      src: `${getLetterBaseUrl()}/${letter}.webm`,
      fingerspelled: true,
      index: i,
      totalInWord: letters.length,
      source: LETTER_DEFAULT_SOURCE,
      license: LETTER_DEFAULT_LICENSE,
    }));
  }

  const entry = manifest?.words?.[word];
  if (entry) {
    return [{
      kind: 'word',
      word,
      token: word,
      src: `${getClipBaseUrl()}/${entry.file}`,
      fingerspelled: false,
      index: 0,
      totalInWord: 1,
      source: entry.source,
      license: entry.license,
    }];
  }

  // Fallback: fingerspell letters a-z, ignore apostrophes
  const letters = word.replace(/'/g, '').split('');
  return letters.map((letter, i) => ({
    kind: 'letter' as const,
    word,
    token: letter,
    src: `${getLetterBaseUrl()}/${letter}.webm`,
    fingerspelled: true,
    index: i,
    totalInWord: letters.length,
    source: LETTER_DEFAULT_SOURCE,
    license: LETTER_DEFAULT_LICENSE,
  }));
};

const emit = (e: AslPlaybackEvent | null) => {
  for (const l of listeners) l(e);
};

const playNext = () => {
  if (currentTimer) {
    clearTimeout(currentTimer);
    currentTimer = null;
  }
  const next = queue.shift();
  if (!next) {
    isPlaying = false;
    emit(null);
    return;
  }
  isPlaying = true;
  emit(next);

  const entry = manifest?.words?.[next.word];
  const duration = next.kind === 'letter'
    ? LETTER_DURATION_MS
    : (entry?.durationMs ?? manifest?.defaultDurationMs ?? DEFAULT_WORD_DURATION_MS);

  currentTimer = setTimeout(playNext, duration);
};

/**
 * Enqueue an ordered list of English words for ASL playback.
 * Idempotency: identical consecutive words inside the same call are de-duped
 * to avoid stutter from repeated transcript chunks.
 */
export const enqueueAslWords = async (words: string[]) => {
  if (!words?.length) return;
  await loadAslManifest();

  const cleaned: string[] = [];
  for (const w of words) {
    const n = normalise(w);
    if (!n) continue;
    if (cleaned[cleaned.length - 1] === n) continue;
    cleaned.push(n);
  }

  for (const w of cleaned) {
    for (const ev of buildEventsForWord(w)) queue.push(ev);
  }

  // Cap the queue so a long monologue doesn't lag the avatar minutes behind speech.
  const MAX_QUEUE = 60;
  if (queue.length > MAX_QUEUE) {
    queue.splice(0, queue.length - MAX_QUEUE);
  }

  if (!isPlaying) playNext();
};

export const subscribeAslPlayback = (listener: Listener): (() => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export const clearAslQueue = () => {
  queue.length = 0;
  if (currentTimer) {
    clearTimeout(currentTimer);
    currentTimer = null;
  }
  isPlaying = false;
  emit(null);
};

/**
 * Pre-warm the manifest + the 26 fingerspelling clips so the first spoken
 * sentence is responsive even on slow networks.
 */
export const prewarmAslAssets = async () => {
  await loadAslManifest();
  if (typeof window === 'undefined' || !('caches' in window)) return;
  try {
    const cache = await caches.open('asl-letters-v1');
    const letters = 'abcdefghijklmnopqrstuvwxyz'.split('');
    await Promise.all(letters.map(async (l) => {
      const url = `${getLetterBaseUrl()}/${l}.webm`;
      const hit = await cache.match(url);
      if (!hit) {
        try {
          const res = await fetch(url, { cache: 'force-cache' });
          if (res.ok) await cache.put(url, res.clone());
        } catch {
          /* offline / 404 — fingerspelling will degrade silently */
        }
      }
    }));
  } catch (err) {
    console.warn('[ASL] prewarm failed', err);
  }
};

export interface AslAttributionSummary {
  attribution?: string;
  totalWords: number;
  bySource: Array<{ source: string; license: string; count: number; samples: string[] }>;
}

/**
 * Roll up the per-clip source+license fields from manifest.json into a
 * small summary suitable for surfacing in the in-app info dialog.
 */
export const getAslAttribution = async (): Promise<AslAttributionSummary | null> => {
  const m = await loadAslManifest();
  if (!m) return null;
  const entries = Object.entries(m.words || {});
  const buckets = new Map<string, { source: string; license: string; count: number; samples: string[] }>();
  for (const [word, entry] of entries) {
    const source = entry.source || 'Unknown';
    const license = entry.license || 'Unspecified';
    const key = `${source}::${license}`;
    let b = buckets.get(key);
    if (!b) {
      b = { source, license, count: 0, samples: [] };
      buckets.set(key, b);
    }
    b.count += 1;
    if (b.samples.length < 4) b.samples.push(word);
  }
  return {
    attribution: m.attribution,
    totalWords: entries.length,
    bySource: Array.from(buckets.values()).sort((a, b) => b.count - a.count),
  };
};