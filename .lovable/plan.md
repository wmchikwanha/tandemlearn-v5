## Next steps for the fingerspell feature

The 26 PNGs are uploaded as **uppercase** (`A.png`…`Z.png`), but the resolver requests **lowercase** (`a.png`). On case-sensitive hosting (Lovable's CDN) this returns 404 and every letter falls back to the placeholder. We need to fix that and then make the feature reachable from the student UI.

### 1. Fix filename casing mismatch
Two options — pick one:
- **(Recommended)** Update `src/utils/fingerspell.ts` to uppercase: `${c.toUpperCase()}.${LETTER_EXT}` — matches your uploaded files, no re-upload needed.
- Or rename the 26 files to lowercase in `public/signs/letters/`.

I'll go with the resolver tweak (one-line change, zero asset churn).

### 2. Add a "Learn Fingerspelling" entry point on the Student Dashboard
Add a card/button in `src/pages/student/Dashboard.tsx` (alongside the existing Hand/Mic icons) that navigates to `/student/fingerspell`. Uses the existing `Hand` lucide icon and primary teal styling to match the rest of the dashboard.

### 3. Polish the Fingerspell page
Small UX upgrades to `src/pages/student/Fingerspell.tsx` / `FingerspellDisplay.tsx`:
- Back button → `/student` (consistent with other student pages).
- Quick-pick alphabet row (A–Z chips) so a learner can tap a letter without typing — useful on mobile and for deaf students who prefer pointing.
- "Play through word" button that highlights each letter in sequence at ~700 ms intervals (helps slow learners follow letter-by-letter spelling).
- Preserve the existing input + grid; keep `onError` placeholder fallback.

### 4. Live-session integration (optional, ask before doing)
In `src/pages/student/LiveSession.tsx`, when the latest transcript word is short (≤ 8 chars) show an inline mini fingerspell strip beneath it, so deaf students see signs for new vocabulary as the teacher speaks. This reuses `FingerspellDisplay` in a compact read-only mode.

### Technical notes
- No new dependencies, no DB changes, no edge functions.
- All changes are client-only and offline-safe (PNGs ship in `/public`).
- Route `/student/fingerspell` already exists in `src/App.tsx`.

### Files to touch
- `src/utils/fingerspell.ts` — uppercase filename + extension already `png`.
- `src/pages/student/Dashboard.tsx` — add navigation card.
- `src/pages/student/Fingerspell.tsx` — back button, alphabet chips, play-through.
- `src/components/FingerspellDisplay.tsx` — add `compact` + `highlightIndex` props for reuse.

Confirm and I'll implement steps 1–3. Say "and live session too" if you want step 4 included.