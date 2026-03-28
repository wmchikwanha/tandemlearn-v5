

# Rebrand: TandemLearn™ — "The Classroom That Adapts to You"

## New Brand Identity

From the logo, the two core brand colors are:
- **Primary — Teal**: ~`174 55% 40%` (the sweeping teal curves)
- **Accent — Coral/Salmon**: ~`12 70% 60%` (the warm accent shape)

These replace the current blue (`217 91% 60%`) primary and orange (`25 95% 53%`) accent.

## What Changes

### 1. Theme Colors (`src/index.css`)
Update both light and dark mode CSS variables:

| Variable | Current | New |
|----------|---------|-----|
| `--primary` | `217 91% 60%` (blue) | `174 55% 40%` (teal) |
| `--accent` | `25 95% 53%` (orange) | `12 70% 60%` (coral) |
| `--ring` | blue | teal |
| `--live` / `--live-glow` | orange | coral |
| `--secondary` | stays green (works with teal) | keep or shift slightly |
| `--sidebar-*` | update primary/ring to teal | teal |

Dark mode variables adjusted accordingly.

### 2. Logo Assets
- Copy `TandemLearn_Logo_Text.png` → `src/assets/logo-text.png` (for landing, auth)
- Copy `TandemLearn_Logo_Only.png` → `public/logo.png` (for favicon, PWA icons, compact spots)
- Update PWA SVG icons (`pwa-192x192.svg`, `pwa-512x512.svg`) to use logo image or teal background

### 3. Landing Page (`src/pages/Index.tsx`)
- Replace text-only "TandemLearn™" heading with the logo image
- Add tagline: **"The Classroom That Adapts to You"**
- Keep "Live Classroom Transcription" as secondary subtitle
- Keep TM symbol (™)
- Update gradient classes from blue/green to teal/coral

### 4. Meta & Manifest
- `index.html`: update `theme-color` to teal (`#2a9d8f`)
- `manifest.json`: update `theme_color`, `background_color`
- Update OG/Twitter meta tags description

### 5. Cascade Across App (24 files reference "TandemLearn")
- **Footer**: branding line already says "TandemLearn™" — keep text, theme colors cascade automatically via CSS vars
- **AboutDialog**: update gradient/icon colors (automatic via CSS vars)
- **Auth page**: add logo image above the auth card
- **RoleSelection**: update welcome heading
- **Legal pages** (Terms, Privacy, Safeguarding, Accessibility): colors cascade automatically
- **Edge functions** (email templates): update gradient colors in inline styles from purple/blue to teal
- **Install page**: colors cascade automatically
- **CredentialsDownloadDialog**: update print template header colors

### 6. Files Modified

| File | Change |
|------|--------|
| `src/index.css` | All CSS variables — teal/coral theme |
| `index.html` | theme-color, favicon reference |
| `public/manifest.json` | theme_color, background_color |
| `public/pwa-192x192.svg` | Teal background |
| `public/pwa-512x512.svg` | Teal background |
| `src/pages/Index.tsx` | Logo image + tagline |
| `src/pages/Auth.tsx` | Add logo above auth card |
| `src/pages/RoleSelection.tsx` | Add logo |
| `src/components/Footer.tsx` | No text change needed (colors cascade) |
| `src/components/AboutDialog.tsx` | No change needed (colors cascade) |
| `supabase/functions/send-student-invitation/index.ts` | Update inline gradient to teal |
| `src/components/lessons/CredentialsDownloadDialog.tsx` | Update print header colors |

### 7. What Stays the Same
- "TandemLearn™" name and ™ symbol throughout
- "© 2026 The Joint Venture" copyright
- All functionality, routes, and components unchanged
- Legal page content unchanged

