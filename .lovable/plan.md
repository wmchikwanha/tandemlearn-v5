

# Plan: Sign-Speak Integration + Build Error Fixes

## Overview
Integrate Sign-Speak's React SDK (`@sign-speak/react-sdk`) to provide real-time ASL avatar translation from transcript text. This replaces the static SVG placeholder signs with animated avatar videos generated from the teacher's speech. Also fix existing `NodeJS.Timeout` build errors.

## Architecture

```text
Teacher speaks → Speech-to-text (existing) → New text sent to SignLanguagePanel
                                              → SignProduction component renders ASL avatar
                                              → Student sees avatar signing in real-time
```

## Implementation

### 1. Fix Build Errors (5 files)
Replace all `NodeJS.Timeout` references with `ReturnType<typeof setTimeout>` in:
- `src/pages/Teacher.tsx` (line 42)
- `src/pages/Student.tsx` (line 353)
- `src/pages/student/LiveSession.tsx` (line 74)
- `src/pages/teacher/Broadcast.tsx` (line 83)
- `src/components/lessons/CreateLessonDialog.tsx` (line 59)

### 2. Store Sign-Speak API Key
Use the `add_secret` tool to request the Sign-Speak API key from you. This will be stored as `SIGN_SPEAK_API_KEY` and used by the edge function.

### 3. Create Edge Function: `sign-speak-proxy`
**New file:** `supabase/functions/sign-speak-proxy/index.ts`

Proxies text to the Sign-Speak RESTful ASL Production API. This keeps the API key server-side and allows rate limiting.
- Accepts `{ text: string, model?: "MALE" | "FEMALE" }` 
- Calls Sign-Speak's `produceSign` endpoint
- Returns the avatar video URL/data
- Includes CORS headers and JWT validation

### 4. Install Sign-Speak React SDK
Add `@sign-speak/react-sdk` as a dependency. This provides the `<SignProduction>` component for rendering ASL avatars directly.

### 5. Create `SignSpeakAvatar` Component
**New file:** `src/components/SignSpeakAvatar.tsx`

A wrapper component that:
- Accepts `text` prop (the current sentence/phrase to translate)
- Renders the `<SignProduction>` component from the SDK with the text
- Supports `model` prop ("MALE"/"FEMALE") for avatar selection
- Shows a loading state while avatar generates
- Falls back to static SVG signs when offline (data saver mode)
- Includes a provider preference setting for future ZSL reconfiguration

### 6. Update `SignLanguagePanel.tsx`
Replace the static SVG display with the `SignSpeakAvatar` component:
- When Sign-Speak is enabled: render `<SignSpeakAvatar>` with recent transcript text
- When offline or data-saver: fall back to existing static SVG keyword matching
- Update the roadmap info dialog to reflect Phase 2 status
- Add a new badge: "AI Avatar" instead of "Demo Mode"

### 7. Update `signLanguageDetector.ts`
Modify to extract full phrases/sentences (not just keywords) for avatar input. The avatar works better with complete phrases than single words. Add a `extractRecentSentence()` function that returns the last spoken sentence from the transcript.

### 8. Update `signLanguageConfig.ts`
- Set `SIGN_LANGUAGE_FEATURES.API_INTEGRATION = true`
- Add Sign-Speak specific config (model preference, sentence buffer size)
- Add a `SIGN_PROVIDER` config field defaulting to `'sign-speak'` for future reconfiguration

### 9. Wire Into Live Sessions
Update the transcript flow in `Student.tsx`, `LiveSession.tsx`, `Teacher.tsx`, and `Broadcast.tsx` to pass the latest transcript sentence to the `SignLanguagePanel` instead of just detected keywords.

## Technical Details

### Sign-Speak SDK Usage
```tsx
import { SignProduction } from '@sign-speak/react-sdk';

<SignProduction 
  text="Hello, welcome to today's lesson" 
  model="MALE" 
/>
```

### API Key Setup
The Sign-Speak API key is set client-side via:
```typescript
import { setKey } from '@sign-speak/react-sdk/network/key';
setKey('your-api-key');
```

Since this runs client-side, we have two options:
- **Option A**: Use the SDK directly with a publishable API key (if Sign-Speak supports restricted keys)
- **Option B**: Proxy through the edge function for all requests (more secure, adds latency)

We will use **Option A** if the key is publishable, otherwise **Option B** with the edge function proxy.

### Data Saver / Offline Fallback
The accessibility context already has `dataSaver` mode. When enabled:
- Skip avatar generation (bandwidth heavy)
- Fall back to existing static SVG keyword matching
- Show a note explaining avatar is disabled to save data

### Future Reconfiguration
The `SIGN_PROVIDER` config makes it straightforward to swap Sign-Speak for Signvrse or a ZSL-specific provider later. The `SignSpeakAvatar` component is isolated so only that file needs changing.

## Files Changed Summary

| File | Change |
|------|--------|
| 5 files with `NodeJS.Timeout` | Fix build errors |
| `src/components/SignSpeakAvatar.tsx` | New - avatar wrapper component |
| `src/components/SignLanguagePanel.tsx` | Update to use avatar |
| `src/utils/signLanguageDetector.ts` | Add sentence extraction |
| `src/utils/signLanguageConfig.ts` | Update feature flags |
| `supabase/functions/sign-speak-proxy/index.ts` | New - API proxy |
| `src/pages/Student.tsx` | Pass sentences to panel |
| `src/pages/student/LiveSession.tsx` | Pass sentences to panel |
| `src/pages/Teacher.tsx` | Pass sentences to panel |
| `src/pages/teacher/Broadcast.tsx` | Pass sentences to panel |

## Prerequisites
You will need a **Sign-Speak API key** from [sign-speak.com](https://sign-speak.com). I will prompt you to enter it once we begin implementation.

