

# Plan: ASL Avatar (3D Signing Avatar) — Bridge Solution

You spoke to **SignVrse** (Kenyan SL in development, Zimbabwean SL not yet funded). To avoid leaving deaf students with only static keyword SVGs while ZSL waits for a funder, we'll bolt on an **ASL 3D avatar** as a "bridge" provider. The system is already provider-agnostic (`SIGN_PROVIDER` in `signLanguageConfig.ts`), so this slots in cleanly and can be replaced with SignVrse the moment Zimbabwean SL ships — no rewrite needed.

## Realistic ASL Avatar Options (Free / Low-Cost)

| Option | What it is | Cost | Quality | Offline |
|---|---|---|---|---|
| **A. JWLib / 3D glTF avatar + manual ASL clips** | Open glTF avatar animated by pre-recorded ASL motion clips per word | Free | Good | Yes |
| **B. SiMAX / Signing Avatar APIs** | Commercial 3D ASL avatars | $$$ | Excellent | No |
| **C. ASL fingerspelling avatar (rule-based)** | A 3D hand model that fingerspells any English word letter-by-letter using the 26 ASL handshapes | Free, self-hosted | Functional, universal | Yes |
| **D. Pre-recorded ASL video clips (MIT ASL-LEX / public domain)** | Map English keywords → short MP4/WebM clips of a real ASL signer | Free clips exist for ~3,000 words | Most natural | Yes (cached) |

**Recommendation**: Ship **C + D combined** as the new `'asl-bridge'` provider:
- **D (video clips)** for any word in our dictionary (vocabulary, common phrases, classroom verbs)
- **C (fingerspelling)** as automatic fallback for any word NOT in the dictionary (proper nouns, new vocab, anything the teacher says off-script)

This guarantees **every spoken word produces a visible sign or fingerspelled handshape** — exactly what enables a non-signing teacher to be understood by a deaf student. No API keys, no monthly costs, fully offline-capable, works on mobile.

## Architecture (slots into existing provider-agnostic system)

Add a new provider value `'asl-bridge'` to `SignProvider` in `signLanguageConfig.ts`. When selected:

```text
Spoken word → transcript → detector
        ↓
   Word in ASL clip dictionary?
   ├── Yes → play /asl/clips/{word}.webm (real signer, ~150KB each)
   └── No  → fingerspell letter-by-letter via /asl/letters/{a..z}.webm (26 clips, ~50KB each)
        ↓
   Render in SignLanguagePanel, queued so phrases play in order
```

## Technical Changes

**New files**
- `public/asl/manifest.json` — dictionary mapping English words → clip filenames + metadata (duration, signer credit). Seed with ~150 classroom-essential words (subjects, numbers, verbs, common phrases). Sourced from public-domain ASL libraries (Bill Vicars / Lifeprint CC-BY, Handspeak free tier, ASL-LEX).
- `public/asl/clips/{word}.webm` — placeholder set (we'll commit ~30 high-priority words; rest lazy-fetched from a CDN URL configurable via env)
- `public/asl/letters/{a..z}.webm` — 26 fingerspelling clips (~1.3MB total, cached by service worker)
- `src/utils/aslPlayer.ts` — queue manager: takes a stream of words, looks up dictionary, falls back to fingerspelling, plays clips back-to-back smoothly with crossfade
- `src/components/SignLanguageAslAvatar.tsx` — `<video>` renderer with caption overlay showing the current word being signed and a `[fingerspelled]` badge when in fallback mode

**Edited**
- `src/utils/signLanguageConfig.ts` — add `'asl-bridge'` provider, expand keyword list to a richer ASL dictionary, expose `ASL_CLIP_BASE_URL` env override for CDN
- `src/components/SignLanguageAvatar.tsx` — when provider is `'asl-bridge'`, delegate to `SignLanguageAslAvatar`
- `src/utils/signLanguageDetector.ts` — add `tokenizeForAsl(transcript)` that returns the ordered word stream (not just one keyword) so the player can sign every spoken word, not just one match per cooldown
- `src/components/SignLanguagePanel.tsx` — header badge shows "ASL Bridge" with a tooltip explaining "American Sign Language avatar — placeholder while Zimbabwean SL is being built with SignVrse"
- `src/components/SouthAfricanSettings.tsx` (or wherever sign provider is selectable) — add a provider picker so teachers/students can toggle: Local Signs / ASL Bridge / SignVrse (greyed out, "Coming soon")
- `docs/SIGN_LANGUAGE_ROADMAP.md` — add a "Phase 1.5: ASL Bridge" section documenting the rationale, the SignVrse partnership status, and the upgrade path
- `public/sw-push.js` — pre-cache the 26 fingerspelling clips so fallback always works offline

## Service Worker / Bandwidth

- 26 letter clips (~1.3MB total) pre-cached on install → fingerspelling always works offline even with zero clip dictionary
- Word clips lazy-loaded and cached on first use (Cache API), so each student naturally builds an offline library of the words their teacher uses most
- Data-Saver mode (already exists) will skip auto-prefetch and fingerspell-only

## SignVrse Migration Path

When SignVrse ships Zimbabwean SL:
1. Flip `SIGN_PROVIDER` to `'signvrse'`
2. Add the SignVrse SDK to `SignLanguageAvatar.tsx` (the `provider !== 'local'` branch already exists as a placeholder)
3. Keep `'asl-bridge'` as a user-selectable fallback for offline / low-bandwidth
4. **Zero database or RLS changes needed** — pure frontend swap

## Out of Scope (this iteration)

- Recording original Zimbabwean SL clips (waiting on funder per your conversation)
- Full NLP-based ASL grammar reordering (English word order ≠ ASL grammar; we sign in spoken order with the fingerspelled fallback — clearly labelled as "transliteration" in the info dialog so users understand it's not native ASL syntax)
- Facial expression / emotion modelling
- Real-time SignVrse SDK integration (requires their API access which isn't released)

## Honest Caveats (will surface in the info dialog)

The info dialog will state plainly: *"This is ASL transliteration — signs play in English word order, not native ASL grammar. It's a bridge to enable communication while Zimbabwean Sign Language support is being developed with SignVrse. Real ASL/ZSL speakers should still be the primary teachers where possible."* This protects the integrity of the platform and respects the deaf community.

