

# Revised Plan: Provider-Agnostic Sign Language Architecture

## Situation

Sign-Speak's avatar production requires a $20/month Pro plan. You're also waiting to hear from Signvrse. Rather than commit to either provider now, we should:

1. **Fix the build errors** (these are blocking regardless)
2. **Build a provider-agnostic architecture** that works with whichever service you choose — Sign-Speak, Signvrse, or another provider
3. **Enhance the existing free local system** so it's more useful right now (sentence extraction, better keyword coverage, smoother UX)

This way, when a provider is confirmed, we just plug in their SDK/API — the rest of the architecture is ready.

## What gets built now

### 1. Fix NodeJS.Timeout build errors (5 files)
Replace `NodeJS.Timeout` with `ReturnType<typeof setTimeout>` across Teacher, Student, LiveSession, Broadcast, and CreateLessonDialog.

### 2. Update `signLanguageConfig.ts`
- Add `SIGN_PROVIDER` field: `'local' | 'sign-speak' | 'signvrse' | 'custom'` — defaults to `'local'`
- Add provider-specific config block (API URL, model preference, sentence buffer size)
- Keep feature flags ready to flip when a provider is chosen

### 3. Update `signLanguageDetector.ts`
- Add `extractRecentSentence()` — extracts the last complete sentence from transcript text
- Keep existing keyword detection as the local fallback
- Export both functions so the panel can use whichever mode is active

### 4. Create `SignLanguageAvatar.tsx` (provider-agnostic wrapper)
- Accepts `text`, `provider`, and `model` props
- When provider is `'local'`: renders existing static SVG keyword signs (current behavior)
- When provider is `'sign-speak'` or `'signvrse'`: renders a placeholder component that says "Avatar provider configured — awaiting API key"
- Makes it trivial to drop in the real SDK later with zero architectural changes

### 5. Update `SignLanguagePanel.tsx`
- Use `SignLanguageAvatar` instead of inline SVG rendering
- Badge shows "Local Signs" (current), "AI Avatar" (when provider active)
- Update roadmap dialog to reflect current status
- Pass full sentences when available, keywords as fallback

### 6. Wire transcript sentences into live sessions
- Update Student.tsx, LiveSession.tsx, Teacher.tsx, Broadcast.tsx to pass latest transcript sentence to SignLanguagePanel via a new `currentSentence` prop

## What this enables

When you hear back from Signvrse (or decide on Sign-Speak Pro):
- Change `SIGN_PROVIDER` from `'local'` to the chosen provider
- Add the API key via secrets
- Implement the ~30 lines of provider-specific rendering in `SignLanguageAvatar.tsx`
- Everything else is already wired up

## Files changed

| File | Change |
|------|--------|
| 5 files with `NodeJS.Timeout` | Fix build errors |
| `src/utils/signLanguageConfig.ts` | Add provider config |
| `src/utils/signLanguageDetector.ts` | Add sentence extraction |
| `src/components/SignLanguageAvatar.tsx` | New — provider-agnostic wrapper |
| `src/components/SignLanguagePanel.tsx` | Use new avatar component |
| `src/pages/Student.tsx` | Pass sentences to panel |
| `src/pages/student/LiveSession.tsx` | Pass sentences to panel |
| `src/pages/Teacher.tsx` | Pass sentences to panel |
| `src/pages/teacher/Broadcast.tsx` | Pass sentences to panel |

No API keys needed. No paid services. Everything works locally now and is ready for a provider when you choose one.

