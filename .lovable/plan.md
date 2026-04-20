

The user wants a report generation feature for teachers/admins to produce student performance reports across standard domains. These reports should be:
- Generatable per student
- Sendable to parents (via guardian portal / WhatsApp / download)
- Saveable as digital copies for the teacher
- Useful for planning

Let me check what data is already available and what's missing.

Existing data sources:
- `lesson_attendance` (attendance %, duration)
- `student_progress` (marks, comments)
- `student_vocabulary` (mastered terms)
- `student_achievements` (badges, streaks)
- `student_feedback` (self-reflections)
- `lesson_summaries` (post-lesson AI summaries)
- `student_documents` (medical/IEP for context)
- `agent_actions` (Muchinda already produces class intelligence)
- `progressExport.ts` already exists for CSV/PDF print

Missing: a per-student narrative report covering "standard domains" (academic performance, attendance, behaviour/engagement, language/communication, social-emotional via feedback, recommendations). No persistence for generated reports, no sharing flow to guardian, no AI narrative.

I have enough context. Presenting the plan.

---

# Plan: Student Performance Report Generator

A new **Walifaki** agent (Swahili-rooted: "report card") that compiles a structured, multi-domain performance report per student, blending data from all existing sources with AI narrative synthesis. Reports are saved as digital records, downloadable as PDF, and shareable to parents via the existing Guardian Portal.

## Standard Domains Covered
1. **Academic Performance** — marks across lessons, trend, top/weak subjects
2. **Attendance & Engagement** — % attended, streaks, sessions joined
3. **Language & Vocabulary** — terms mastered vs. introduced, dialect terms encountered (Rurimi)
4. **Comprehension** — Nzwisiso confusion alerts triggered, post-lesson summary engagement
5. **Social-Emotional / Voice** — student feedback themes, challenges raised
6. **Achievements** — badges earned in period
7. **Teacher Narrative & Recommendations** — AI-drafted, teacher-editable

---

## Database

**New table: `student_reports`**
```
id, student_id, generated_by (teacher_id), period_start, period_end,
report_json (jsonb: all domain blocks),
teacher_narrative (text, editable),
teacher_recommendations (text, editable),
status: 'draft' | 'finalised' | 'shared',
shared_with_guardian_at, shared_via_whatsapp_at,
created_at, updated_at
```

**RLS:**
- Teachers: full CRUD on reports for their linked students
- Admins: full CRUD on all reports
- Students: SELECT own reports where `status != 'draft'`
- Guardian portal: SELECT via `guardian_access_codes` lookup (extend existing edge function)

---

## Backend

**New edge function: `walifaki-generate-report`**
- Input: `{ studentId, periodDays (default 30), lessonIds? }`
- Aggregates: attendance, progress marks, vocabulary, achievements, feedback, lesson_summaries, agent_actions for the period
- Calls Lovable AI (`google/gemini-2.5-flash`) to synthesise:
  - 3-sentence narrative per domain
  - Strengths (3 bullets)
  - Areas for growth (3 bullets)
  - Recommendations for parents (3 actionable bullets)
- Returns structured JSON, persists draft to `student_reports`
- Logs to `agent_actions` (agent_name: "Walifaki")

**Extend `guardian-lookup`** to surface shared reports for the guardian's student.

---

## Frontend

**New components:**
- `src/components/reports/StudentReportGenerator.tsx` — modal launched from any student row. Period picker, "Generate" button, live preview of all domain blocks with teacher-editable narrative/recommendations textareas, "Save Draft", "Finalise", "Share with Guardian", "Download PDF", "Send via WhatsApp"
- `src/components/reports/StudentReportView.tsx` — read-only render used in the modal preview, the guardian portal, and the PDF
- `src/utils/studentReportPDF.ts` — extends the pattern from `progressExport.ts` for a single-student multi-domain print layout (header with school + student details, domain sections with charts/badges, signature line)
- `src/components/reports/ReportsHistoryList.tsx` — list of past reports per student with status badges and re-share actions

**Integration points:**
- **Teacher Lessons page** (`src/pages/teacher/Lessons.tsx`) — "Generate Report" button on each student row in the progress dialog
- **Admin Student Hub** (`src/components/admin/StudentHub.tsx`) — "Reports" tab inside `StudentProfileDialog` listing history + generate
- **Guardian Dashboard** (`src/pages/GuardianDashboard.tsx`) — new "Reports" section showing finalised+shared reports with download

---

## Sharing Flow
- **Guardian portal**: when status flips to `shared`, parent sees report in `/guardian` (they already have an access code)
- **WhatsApp**: reuse `WhatsAppShare.tsx` to send a link `/guardian?code=XXX#report-{id}`
- **PDF download**: client-side render via the same print-to-PDF approach used in `progressExport.ts`

---

## Files

**New**
- `src/components/reports/StudentReportGenerator.tsx`
- `src/components/reports/StudentReportView.tsx`
- `src/components/reports/ReportsHistoryList.tsx`
- `src/utils/studentReportPDF.ts`
- `supabase/functions/walifaki-generate-report/index.ts`
- migration: `student_reports` table + RLS

**Edited**
- `src/pages/teacher/Lessons.tsx` — add report trigger
- `src/components/admin/StudentProfileDialog.tsx` — add Reports tab
- `src/pages/GuardianDashboard.tsx` — surface shared reports
- `supabase/functions/guardian-lookup/index.ts` — return shared reports
- memory: add `mem://features/student-performance-reports`

## Out of Scope (this iteration)
- Email delivery (Resend) — sharing is via Guardian Portal + WhatsApp link
- Multi-student batch report generation
- Report templates customisable per school
- Translating reports into Shona/Zulu (can add via Rurimi later)

