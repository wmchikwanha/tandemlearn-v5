## Problem

The student's previous sentence keeps disappearing whenever they pause and start a new sentence. This happens despite the existing `appendSpeakerEntry` and `transcriptSyncRef` work.

## Root cause

There are three compounding bugs in `src/pages/student/LiveSession.tsx`:

### 1. Web Speech API re-emits prior finals concatenated with new speech (primary bug)

Mobile/Chrome's continuous SpeechRecognition often re-emits the previous final result *prepended* to the new one when speech resumes after a brief pause. Example:
- Pause 1 finalises: `"Hello world"` → written as line A
- Pause 2 finalises: `"Hello world. How are you"` → not an exact duplicate, so it's written as line B

The user *perceives* this as "my first sentence got overwritten" because the new line repeats the old text plus the new sentence — but really the same words show up again in the latest line. We must strip the prior-final prefix before appending.

### 2. `appendSpeakerEntry` writes the same line twice (UI flash + DB clobber)

The flow is:
1. Optimistically append against `transcriptRef.current` → `setTranscript(updated)`
2. Inside the queue: refetch DB, append against server text → `setTranscript(merged)`

If a teacher write lands between the optimistic update and the queued fetch, the queued fetch reads a server value that already contains the student's optimistic line broadcast back to itself via realtime — but the local `transcriptRef.current` was overwritten by the realtime echo. The student then re-appends the same sentence, dedupes against the *wrong* last line, and effectively replaces.

### 3. Realtime echo overwrites in-flight local state

The student's `live_transcription` UPDATE handler does an unconditional `setTranscript(payload.new.transcription_text)` even while `transcriptSyncRef` has a pending write in the queue. This drops un-flushed local content.

## Fix

Edit `src/pages/student/LiveSession.tsx` only.

### A. Strip prior final from incoming SpeechRecognition results

In the `recognition.onresult` block (around line 567-589), before sending to `updateTranscriptWithStudent`:

- Keep `lastFinalTranscriptRef.current` as the cumulative previous final.
- If `finalTranscript` starts with `lastFinalTranscriptRef.current` (case/space-insensitive), trim that prefix off and only send the **delta**.
- If, after trimming, the delta is empty, skip.
- If the new final is a brand-new utterance (doesn't start with the prior), keep as-is.
- Reset `lastFinalTranscriptRef` to empty whenever the student stops/restarts the mic, so next session starts clean.

### B. Single-pass write through the sync queue

Refactor `updateTranscriptWithStudent`:
- Remove the *optimistic* `setTranscript` / `transcriptRef` mutation that happens before the queued DB call.
- Do the entire compute-merge-write strictly inside `transcriptSyncRef.current.then(...)` using the freshly-fetched server text as the source of truth.
- After the DB update succeeds, set `transcriptRef.current` and `setTranscript` once with the merged result.
- This eliminates the dual-write race and the UI never shows a value the DB doesn't have.

### C. Realtime echo merge guard

In `setupRealtimeSubscription` (around lines 310-335):
- Track a `pendingLocalWritesRef` counter that increments at the start of each queued student write and decrements on completion.
- If `pendingLocalWritesRef.current > 0` when a realtime UPDATE arrives, **skip** `setTranscript` for that payload (our pending write will produce the canonical merged text shortly).
- Otherwise apply the realtime payload as today.

### D. Minor: reset `lastFinalTranscriptRef` in `stopStudentRecording`

Already partly done; ensure both `pendingTranscriptRef` and `lastFinalTranscriptRef` are cleared so a new mic session doesn't carry stale prefix state.

## Verification steps

1. As a student, raise hand, get unmuted, speak three sentences with ~2-second pauses between each.
2. Confirm all three sentences appear as separate `[Student Name]:` lines, none repeated, none missing.
3. Have the teacher speak between the student's second and third sentences. Confirm the teacher line appears between them and no student content is lost.
4. Refresh the student tab mid-session and confirm the full transcript loads from the server with no duplicates.

## Files touched

- `src/pages/student/LiveSession.tsx` (only file edited)

No database, edge function, or teacher-side changes required.