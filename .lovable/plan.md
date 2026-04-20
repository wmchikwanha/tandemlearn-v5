

# Plan: Walifaki — Student Performance Report Generator

A new **Walifaki** AI agent (Swahili-rooted: "report card") that compiles a structured, multi-domain performance report per student, blending data from all existing sources with AI narrative synthesis. Reports are saved as digital records, downloadable as PDF, and shareable to parents via the existing Guardian Portal or WhatsApp.

## Standard Domains Covered

1. **Academic Performance** — marks across lessons, trend, top/weak subjects
2. **Attendance & Engagement** — % attended, streaks, sessions joined
3. **Language & Vocabulary** — terms mastered vs. introduced, dialect terms (Rurimi)
4. **Comprehension** — Nzwisiso confusion alerts, post-lesson summary engagement
5. **Social-Emotional / Voice** — student feedback themes, challenges raised
6. **Achievements** — badges earned in period
7. **Teacher Narrative & Recommendations** — AI-drafted, teacher-editable

## Database

New table **`student_reports`**:
- `id, student_id, generated_by, period_start, period_end`
- `report_json` (jsonb: all domain blocks)
- `teacher_narrative`, `teacher_recommendations` (text, editable)
- `status: 'draft' | 'finalised' | 'shared'`
- `shared_with_guardian_at`, `shared_via_whatsapp_at`
- `created_at`, `updated_at`

**RLS:**
- Teachers: full CRUD for their linked students
- Admins: full CRUD on all reports
- Students: SELECT own reports where `status != 'draft'`
- Guardian portal: SELECT via existing `guardian_access_codes` lookup (extend edge function)

## Backend

**New edge function `walifaki-generate-report`**
- Input: `{ studentId, periodDays (default 30), lessonIds? }`
- Aggregates: attendance, marks, vocabulary, achievements, feedback, lesson_summaries, agent_actions
- Calls Lovable AI (`google/gemini-2.5-flash`) to synthesise per-domain narrative + 3 strengths + 3 growth areas + 3 parent recommendations
- Returns structured JSON, persists draft to `student_reports`
- Logs to `agent_actions` (agent_name: "Walifaki")

**Extend `guardian-lookup`** to return finalised+shared reports for the student.

## Frontend

**New components:**
- `src/components/reports/StudentReportGenerator.tsx` — modal with period picker, "Generate" button, live preview, editable narrative/recommendations textareas, actions: Save Draft / Finalise / Share with Guardian / Download PDF / Send via WhatsApp
- `src/components/reports/StudentReportView.tsx` — read-only render reused in modal preview, guardian portal, and PDF
- `src/components/reports/ReportsHistoryList.tsx` — past reports with status badges and re-share
- `src/utils/studentReportPDF.ts` — print-to-PDF using same pattern as `progressExport.ts`

**Integration points:**
- **Teacher Lessons** (`src/pages/teacher/Lessons.tsx`) — "Generate Report" button per student row
- **Admin Student Hub** (`src/components/admin/StudentProfileDialog.tsx`) — new Reports tab
- **Guardian Dashboard** (`src/pages/GuardianDashboard.tsx`) — Reports section for shared reports

## Sharing Flow
- **Guardian portal**: status → `shared` makes report visible at `/guardian` via access code
- **WhatsApp**: reuses `WhatsAppShare` pattern with deep link `/guardian?code=XXX#report-{id}`
- **PDF**: client-side print render

## Files

**New**
- `src/components/reports/StudentReportGenerator.tsx`
- `src/components/reports/StudentReportView.tsx`
- `src/components/reports/ReportsHistoryList.tsx`
- `src/utils/studentReportPDF.ts`
- `supabase/functions/walifaki-generate-report/index.ts`
- Migration: `student_reports` table + RLS

**Edited**
- `src/pages/teacher/Lessons.tsx`
- `src/components/admin/StudentProfileDialog.tsx`
- `src/pages/GuardianDashboard.tsx`
- `supabase/functions/guardian-lookup/index.ts`
- Memory: add `mem://features/student-performance-reports`

## Out of Scope
- Email delivery via Resend (sharing is Guardian Portal + WhatsApp)
- Batch multi-student generation
- Per-school customisable templates
- Auto-translation of reports (future Rurimi integration)

