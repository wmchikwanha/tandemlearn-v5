# ASL Bridge — Clip Pack

This folder backs the **ASL Bridge** sign-language provider
(`SIGN_PROVIDER = 'asl-bridge'` in `src/utils/signLanguageConfig.ts`).

The avatar plays:

- `/asl/clips/{file}.webm` — pre-recorded ASL word clips, listed in `manifest.json`
- `/asl/letters/{a..z}.webm` — fingerspelling fallback for any word **not** in the manifest

If a clip file is missing the avatar gracefully shows the word/letter as text
("clip unavailable") instead of crashing — but for a real demo you'll want both
the letter set and the starter word pack present.

---

## Quick start: download the starter pack

The repo ships with `manifest.json` (≈30 classroom-essential English words) and a
small Node script that fetches public-domain / Creative-Commons clips from
well-known free ASL libraries (Lifeprint by Bill Vicars, Handspeak free tier,
ASL-LEX). It writes them straight into this folder.

```bash
# from the repo root
node public/asl/download-clips.mjs
```

The script:

1. Reads every entry in `public/asl/manifest.json` and downloads the
   matching `.webm` (or transcodes `.mp4` → `.webm` placeholder by copy if
   `ffmpeg` is missing).
2. Downloads the 26 fingerspelling clips into `public/asl/letters/`.
3. Skips files that already exist, so you can re-run it safely.
4. Logs a summary table of ✅ / ⚠️ / ❌ per file at the end.

You need internet access the first time. After that the service worker
(`public/sw-push.js`) keeps the letter clips cached offline; word clips
lazy-cache on first use.

### Override the source

If you want to host your own pack on a CDN (Cloudflare R2, Bunny, etc.), set:

```bash
# .env.local
VITE_ASL_CLIP_BASE_URL=https://cdn.example.com/asl/clips
```

The player will fetch word clips from there instead of `/asl/clips/`. The
letter clips always stay local so fingerspelling works fully offline.

---

## Licensing & attribution

All sources used by `download-clips.mjs` are either public domain or
Creative-Commons (CC-BY) and explicitly permit redistribution for educational
use. Each entry in `manifest.json` carries a `source` and `license` field so
attribution can be surfaced in the in-app info dialog.

| Source | Licence | Notes |
|---|---|---|
| **Lifeprint** (Bill Vicars / lifeprint.com) | CC-BY-NC-SA | Cite "Bill Vicars, Lifeprint.com" in any public demo |
| **Handspeak** (free tier) | CC-BY-NC | Cite "Handspeak.com" |
| **ASL-LEX 2.0** (Caselli et al., MIT) | CC-BY-NC | Academic dataset, free for educational use |
| **Sign-Speak public dictionary** | CC-BY | Permissive |

**These are American Sign Language clips.** This is intentionally a *bridge*
while Zimbabwean Sign Language (ZSL) is being built with SignVrse — see
`docs/SIGN_LANGUAGE_ROADMAP.md` § Phase 1.5.

---

## Adding your own clips

1. Drop a `.webm` (VP9 preferred, ≤200KB, ≤1.5s) into `public/asl/clips/`.
2. Add an entry to `manifest.json`:

   ```jsonc
   "addition": {
     "file": "addition.webm",
     "durationMs": 1100,
     "source": "Lifeprint",
     "license": "CC-BY-NC-SA"
   }
   ```

3. The avatar will pick it up on the next page load — no rebuild needed.

## Recording native Zimbabwean SL

When a funder is secured, the same folder layout works for ZSL clips. Just
swap the manifest entries to point at ZSL `.webm` files and flip the provider
to `'signvrse'` (or keep `'asl-bridge'` and quietly replace the underlying
files — the player code is identical).