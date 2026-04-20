/**
 * ASL Usage Logger — batches per-clip playback events and flushes them to the
 * agent_actions table so we can report which clips were actually used in real
 * lessons (impact metric for funders + product analytics).
 *
 * Subscribes to the global aslPlayer stream. Each event records:
 *   { word, source, license, fingerspelled, kind, timestamp }
 *
 * To avoid hammering the DB during a 30-min lesson, events are buffered and
 * flushed every 30s (or on visibility change / unload).
 */
import { supabase } from '@/integrations/supabase/client';
import { subscribeAslPlayback, type AslPlaybackEvent } from './aslPlayer';

interface BufferedClip {
  word: string;
  token: string;
  source?: string;
  license?: string;
  fingerspelled: boolean;
  kind: 'word' | 'letter';
  at: number;
}

const FLUSH_INTERVAL_MS = 30_000;
const MAX_BUFFER = 500; // hard cap per browser tab

let buffer: BufferedClip[] = [];
let timer: ReturnType<typeof setInterval> | null = null;
let unsub: (() => void) | null = null;
let lessonId: string | null = null;
let sessionName: string | null = null;
let started = false;

const flush = async () => {
  if (buffer.length === 0) return;
  const batch = buffer.splice(0, buffer.length);

  // Roll up: count plays per (word, source, license, fingerspelled)
  const rollup = new Map<string, {
    word: string;
    source?: string;
    license?: string;
    fingerspelled: boolean;
    plays: number;
  }>();
  for (const c of batch) {
    const key = `${c.word}::${c.source ?? ''}::${c.license ?? ''}::${c.fingerspelled}`;
    const existing = rollup.get(key);
    if (existing) existing.plays += 1;
    else rollup.set(key, {
      word: c.word,
      source: c.source,
      license: c.license,
      fingerspelled: c.fingerspelled,
      plays: 1,
    });
  }

  const clips = Array.from(rollup.values());
  const totalPlays = batch.length;
  const fingerspelledCount = batch.filter((c) => c.fingerspelled).length;
  const wordClipCount = totalPlays - fingerspelledCount;

  try {
    const { data: { user } } = await supabase.auth.getUser();
    await supabase.from('agent_actions').insert({
      agent_name: 'asl-bridge',
      action_type: 'clip_playback_batch',
      status: 'completed',
      target_user_id: user?.id ?? null,
      lesson_id: lessonId,
      session_name: sessionName,
      input_summary: `${totalPlays} clip plays (${wordClipCount} word, ${fingerspelledCount} fingerspelled)`,
      output_summary: `${rollup.size} unique clip(s)`,
      impact_metric: {
        total_plays: totalPlays,
        word_clip_plays: wordClipCount,
        fingerspelled_plays: fingerspelledCount,
        unique_clips: rollup.size,
        clips,
        window_started_at: batch[0]?.at,
        window_ended_at: batch[batch.length - 1]?.at,
      },
    });
  } catch (err) {
    // Re-buffer on failure so we try again next flush — but cap to avoid runaway memory.
    if (buffer.length < MAX_BUFFER) buffer.unshift(...batch.slice(0, MAX_BUFFER - buffer.length));
    console.warn('[ASL usage] flush failed, will retry', err);
  }
};

const onPlayback = (e: AslPlaybackEvent | null) => {
  if (!e) return;
  if (buffer.length >= MAX_BUFFER) return; // drop silently when capped
  buffer.push({
    word: e.word,
    token: e.token,
    source: e.source,
    license: e.license,
    fingerspelled: e.fingerspelled,
    kind: e.kind,
    at: Date.now(),
  });
};

/**
 * Start logging ASL playback. Idempotent — subsequent calls update the lesson
 * context (so flushes after lesson change carry the new lesson_id).
 */
export const startAslUsageLogging = (ctx: { lessonId?: string | null; sessionName?: string | null } = {}) => {
  lessonId = ctx.lessonId ?? null;
  sessionName = ctx.sessionName ?? null;
  if (started) return;
  started = true;
  unsub = subscribeAslPlayback(onPlayback);
  timer = setInterval(flush, FLUSH_INTERVAL_MS);

  if (typeof window !== 'undefined') {
    window.addEventListener('beforeunload', flush);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') flush();
    });
  }
};

/** Stop logging and flush any remaining events. */
export const stopAslUsageLogging = async () => {
  if (!started) return;
  started = false;
  if (unsub) { unsub(); unsub = null; }
  if (timer) { clearInterval(timer); timer = null; }
  await flush();
};
