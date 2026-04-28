## Plan

Replace the student speech write path with the same sentence-level flow the teacher uses, instead of the custom same-speaker merge logic that is currently collapsing multiple student sentences into one long line.

### What I’ll change

1. Align student speech chunking with the teacher flow
- Update `src/pages/student/LiveSession.tsx` so each finalized student utterance is handled the same way the teacher’s `onresult` handler works:
  - take only the finalized speech chunk
  - dedupe obvious repeats from Web Speech
  - add punctuation if missing
  - append it as its own transcript line with timestamp
- Keep the student-specific floor-control behavior (only record when unmuted, auto-stop on silence), but stop using custom sentence-merging behavior.

2. Remove the logic that creates run-on student sentences
- Remove or bypass `appendSpeakerEntry()` behavior that merges consecutive lines from the same speaker.
- Specifically stop stripping terminal punctuation from the previous student line and appending the next chunk onto it.
- Ensure a lengthy pause results in a new transcript line, matching the teacher experience.

3. Simplify the student sync path
- Refactor `updateTranscriptWithStudent()` to mirror the teacher’s `updateTranscript()` pattern:
  - fetch latest server transcript
  - append a single new student line
  - write back the full updated transcript
- Preserve the existing protection against stale realtime echoes so student updates do not get overwritten while a local write is in flight.

4. Reduce future drift between teacher and student logic
- Normalize the student transcript write path to follow the teacher structure as closely as possible.
- If the code allows cleanly, I’ll extract the shared “append finalized transcript line” behavior into a small common helper so the two flows cannot drift again.

5. Validate the exact failure case you described
- Verify that four spoken student sentences become four properly separated transcript entries instead of one continuous paragraph.
- Verify that pauses preserve sentence boundaries.
- Verify that duplicate Web Speech finals are still filtered out.

### Why this is happening now

The student flow is not actually mirroring the teacher flow.

In `src/pages/student/LiveSession.tsx`, the current `appendSpeakerEntry()` helper merges any new student text into the previous student line whenever the last transcript line belongs to the same speaker. It also removes the previous line’s ending punctuation before appending the next chunk. That is exactly why multiple separate student sentences are being flattened into one long run-on sentence.

The teacher flow in `src/pages/teacher/Broadcast.tsx` does not do that. It appends each finalized utterance as a new timestamped line. So the teacher gets natural sentence separation while the student does not.

### Files involved
- `src/pages/student/LiveSession.tsx`
- possibly a small shared utility if extracting the common append logic is the cleanest way to prevent this from breaking again

### Technical details
- Keep `SpeechRecognition.continuous = true` and `interimResults = true` for the student.
- Keep the current student unmute/mute gating and silence timeout behavior.
- Remove same-speaker transcript line merging from the student write path.
- Preserve duplicate-final protection, but only for deduping recognition repeats, not for joining separate sentences.
- Keep timestamps and speaker labels in the existing transcript format:
  - `[Student Name]: sentence. | 10:42 AM`

### Expected result
- Student speech will be segmented like teacher speech.
- Separate student sentences will stay separate after pauses.
- No more long continuous student run-on entries caused by local merge logic.