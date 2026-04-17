

Looking at this request: when a student is unmuted (gets the floor), they need to also broadcast video so the teacher and class can see them sign. Default: video on when unmuted. Student can opt to hide video.

Let me check the current architecture to understand what exists.

Current state:
- `SignLanguageVideoPublisher.tsx` exists for teachers (LiveKit publisher)
- `SignLanguageVideoViewer.tsx` exists for viewers
- LiveKit room per lesson (`lesson_{lessonId}`)
- `livekit-token` edge function handles publisher/subscriber roles
- Floor control via `session_participants.is_unmuted`
- Student `LiveSession.tsx` reacts to unmute by starting speech recognition

What needs to change:
1. Student auto-publishes video when unmuted (mirroring speech behavior)
2. Student gets a "hide video" toggle (default: visible)
3. Teacher viewer needs to display student video feeds (not just one interpreter feed)
4. Token function needs to authorize students as publishers when they have the floor
5. Multi-publisher viewer UI on teacher side showing whoever is currently signing

# Plan: Two-Way Sign Language Video Exchange

## Goal
When a student is unmuted, their camera auto-publishes to the LiveKit room alongside their speech, mirroring Zoom/Meet interactivity. Student can toggle video off but remains unmuted. Teacher and classmates see the active student's video.

## Changes

### 1. Token Authorization (`supabase/functions/livekit-token/index.ts`)
- Allow students to request `publisher` role, but only grant publish permission when their `session_participants.is_unmuted = true` for that lesson.
- Subscribers (other students) keep current read-only token.

### 2. New Component: `StudentVideoPublisher.tsx`
- Mirrors `SignLanguageVideoPublisher` but scoped to student floor.
- Auto-connects + publishes camera when `isUnmuted` prop becomes true.
- Auto-disconnects when unmuted becomes false.
- Local "Hide my video" toggle (default off = visible). Persists choice in `localStorage` per lesson.
- Camera selector (front-facing default on mobile).
- Local self-preview (small, muted, mirrored).

### 3. Student Side: `src/pages/student/LiveSession.tsx`
- Mount `StudentVideoPublisher` whenever the student is in the lesson.
- Pass `isUnmuted`, `lessonId`, `sessionName`.
- Show "Video on / Video off" indicator next to mic indicator in header.

### 4. Teacher Side: Multi-Participant Viewer
- Extend `SignLanguageVideoViewer.tsx` (or create `ClassroomVideoGrid.tsx`) to:
  - Subscribe to ALL remote video tracks in the room, not just first one.
  - Render a small grid: interpreter/teacher feed (large) + active student feeds (tiles).
  - Show participant name overlay.
- Used in `Broadcast.tsx` so teacher sees the signing student.

### 5. Classmate Side
- Existing `SignLanguageVideoViewer` already subscribes to the room; with multi-track support it will surface the active student feed too.

### 6. Floor Control Integration
- No DB schema change needed — reuse `is_unmuted` as the single source of truth for both audio + video floor.
- When teacher mutes a student, video auto-stops (publisher unsubscribes from RoomEvent.Disconnected or via prop change).

### 7. UI/UX Details
- Default state on first unmute: video ON (as requested).
- Toggle button: "Hide my video" / "Show my video" — non-destructive, doesn't lower hand or mute.
- Privacy reassurance toast on first unmute: "Your camera is on so the class can see you sign. Tap to hide."
- Bandwidth: use `VideoPresets.h360` for student tiles (lower than teacher's h540) to suit rural networks.

## Files

**New**
- `src/components/StudentVideoPublisher.tsx`
- `src/components/ClassroomVideoGrid.tsx` (multi-track subscriber)

**Edited**
- `supabase/functions/livekit-token/index.ts` — student publisher role gated on unmute
- `src/pages/student/LiveSession.tsx` — mount publisher, header indicator
- `src/pages/teacher/Broadcast.tsx` — replace single viewer with `ClassroomVideoGrid`
- `src/components/SignLanguagePanel.tsx` — accept multi-feed mode for student dashboards

## Out of Scope (this iteration)
- Recording student video
- Spotlight/pin controls
- Background blur

