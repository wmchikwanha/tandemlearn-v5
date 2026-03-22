

# Plan: Engagement Features — AI Summaries, Vocabulary Helper, Achievements

## Why This Beats Google Classroom
Google Classroom is a file-sharing and assignment tool. These three features create an **engagement loop** unique to deaf/inclusive education: attend class → AI generates visual summary → vocabulary cards reinforce learning → achievements reward consistency. No generic LMS does this.

## Feature 1: AI Visual Lesson Summary

**What students see:** After a lesson ends, a "Review with AI" button appears on their dashboard and in the transcript view. Tapping it generates a structured summary with key points, vocabulary, and a "What to revise" section — all from the transcript text.

**Implementation:**
- New edge function `generate-lesson-summary` that sends the transcript to Lovable AI (Gemini Flash) with a prompt tuned for deaf-education-friendly output (simple English, visual structure, vocabulary highlighted)
- New `lesson_summaries` table to cache generated summaries (lesson_id, student_id, summary_json, created_at)
- New `LessonSummaryCard` component on student dashboard showing the AI-generated summary in a clean card format with sections: Key Points, Vocabulary, What to Revise
- Button on saved transcripts page to generate/view summary
- RLS: students see own summaries, teachers see summaries for their lessons

## Feature 2: AI Vocabulary Helper

**What students see:** Each lesson summary includes extracted key terms. Students can tap any term to see a simple definition, example sentence, and (future) sign language reference. Terms are saved to a personal "Word Bank" they can review anytime.

**Implementation:**
- The `generate-lesson-summary` edge function also extracts vocabulary with definitions (single AI call, structured output via tool calling)
- New `student_vocabulary` table (student_id, term, definition, example_sentence, lesson_id, mastered boolean, created_at)
- New `VocabularyBank` component — a flashcard-style review page accessible from student dashboard
- Students can mark terms as "mastered" to track progress
- RLS: students manage own vocabulary

## Feature 3: Achievements & Streaks

**What students/teachers see:** Badges appear on dashboards. Students earn achievements for attendance streaks, participation milestones, vocabulary mastery, and lesson completion. A streak counter shows consecutive days of attendance.

**Achievements include:**
- 🔥 Attendance streaks (3-day, 7-day, 30-day)
- 📚 "Bookworm" — reviewed 5 lesson summaries
- 🗣️ "Active Learner" — raised hand 10 times
- 📝 "Word Collector" — added 20 words to vocabulary bank
- ⭐ "Top Marks" — scored 90%+ on any lesson
- 🎓 "First Steps" — completed first lesson

**Implementation:**
- New `student_achievements` table (student_id, achievement_type, earned_at, metadata jsonb)
- New `achievement_definitions` — hardcoded in a config file (no table needed), defines thresholds
- Achievement check runs client-side after key actions (joining session, saving transcript, adding vocab)
- New `AchievementBadge` component and `AchievementsList` component on student dashboard
- Streak calculated from `lesson_attendance` table (already exists)
- Toast notification when a new achievement is unlocked
- Teachers see aggregate achievement stats for their class

## Database Changes (2 migrations)

**Migration 1 — Summaries & Vocabulary:**
```sql
CREATE TABLE lesson_summaries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  lesson_id uuid NOT NULL,
  student_id uuid NOT NULL,
  summary_json jsonb NOT NULL,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE student_vocabulary (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL,
  lesson_id uuid,
  term text NOT NULL,
  definition text,
  example_sentence text,
  mastered boolean DEFAULT false,
  created_at timestamptz DEFAULT now()
);
```

**Migration 2 — Achievements:**
```sql
CREATE TABLE student_achievements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL,
  achievement_type text NOT NULL,
  earned_at timestamptz DEFAULT now(),
  metadata jsonb DEFAULT '{}',
  UNIQUE(student_id, achievement_type)
);
```

All three tables get RLS policies for student self-access and teacher/admin read access.

## New Files

| File | Purpose |
|------|---------|
| `supabase/functions/generate-lesson-summary/index.ts` | AI summary + vocabulary extraction |
| `src/components/student/LessonSummaryCard.tsx` | Displays AI summary |
| `src/components/student/VocabularyBank.tsx` | Flashcard-style word review |
| `src/components/student/AchievementsList.tsx` | Badge grid display |
| `src/components/student/AchievementBadge.tsx` | Individual badge component |
| `src/utils/achievementChecker.ts` | Logic to check/award achievements |
| `src/utils/achievementDefinitions.ts` | Achievement types and thresholds |

## Modified Files

| File | Change |
|------|---------|
| `src/pages/student/Dashboard.tsx` | Add summary cards, achievements section, streak counter |
| `src/pages/Transcripts.tsx` | Add "Generate Summary" button |
| `src/pages/teacher/Dashboard.tsx` | Show class achievement stats |
| `src/App.tsx` | Add vocabulary bank route |

## Build Order
1. Database migrations (all 3 tables + RLS)
2. Edge function for AI summary + vocabulary
3. Summary card component + dashboard integration
4. Vocabulary bank page
5. Achievement system (definitions, checker, UI)
6. Teacher-side achievement visibility

## Technical Notes
- AI summaries use Lovable AI (Gemini Flash) via the existing gateway — no new API keys needed
- Structured output via tool calling ensures consistent JSON format for summaries
- Achievement checking is lightweight client-side logic — no edge function needed
- Streak calculation queries `lesson_attendance` which already tracks join dates

