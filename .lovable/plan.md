# Three-Pillar Knowledge & Personalisation System

This plan introduces three interconnected features: an admin-only Curriculum Repository, a Student Profile Hub, and a Student Feedback Portal. Together they enable personalised, inclusive lesson generation powered by the existing agentic architecture.

---

## Pillar 1: Curriculum Repository (Admin-Only Knowledge Base)

**Purpose**: A private repository where admins upload national curriculum documents, syllabi, and standards. Teachers use AI to generate bespoke lessons from this corpus.

### Database

- New `curriculum_documents` table: `id`, `title`, `description`, `subject_area`, `grade_level`, `file_name`, `file_path`, `file_type`, `file_size`, `uploaded_by`, `created_at`
- RLS: Admin-only for INSERT/UPDATE/DELETE. Teachers get SELECT access for AI-assisted lesson generation.
- Storage bucket `curriculum_repository` (private, admin-write only).

### UI

- New tab "Curriculum" on Admin Dashboard with upload interface (reuse `LessonMaterialsUpload` pattern) and document list.
- New "Generate from Curriculum" button on Teacher Lessons page that opens a dialog where teachers describe what they need, selects curriculum docs, and an edge function uses AI to produce a draft lesson plan with materials list.

### Edge Function

- `generate-from-curriculum/index.ts`: Fetches selected curriculum doc content, combines with teacher's prompt (grade, subject, learning objectives, accessibility needs), calls Lovable AI to generate structured lesson plan JSON. Teacher reviews and saves as a new lesson.

---

## Pillar 2: Student Profile Hub (Learner Dossier)

**Purpose**: A comprehensive per-student view aggregating results, history, uploaded reports (doctor's notes, IEP documents), and external SMS links. Enables personalised homework and assessment generation. The teacher can pass on lessons/homework individually to a student feeding into the students personal learning materials inbox

### Database

- New `student_documents` table: `id`, `student_id`, `document_type` (enum: medical_report, iep, assessment, other), `title`, `file_name`, `file_path`, `file_type`, `file_size`, `link_url`, `uploaded_by`, `notes`, `is_confidential`, `created_at`
- RLS: Admin full access. Teachers can SELECT for their linked students only. Students cannot see (confidential by default).
- Storage bucket `student_documents` (private).

### UI

- New "Student Hub" tab on Admin Dashboard showing student list. Clicking a student opens a comprehensive profile dialog with tabs:
  - **Overview**: Name, enrolled lessons, attendance rate, average marks (pulled from existing `student_progress`, `lesson_attendance`).
  - **Documents**: Upload/view medical reports, IEP docs, external links to SMS systems.
  - **AI Actions**: "Generate Personalised Homework" and "Generate Adapted Assessment" buttons.
- Teachers see a simplified version when viewing their own students (via existing student progress dialog), with a "View Learner Profile" link.

### Edge Function

- `generate-personalised-work/index.ts`: Takes student_id, lesson_id, work_type (homework/assessment). Fetches student's documents, progress history, vocabulary mastery, attendance patterns, and any feedback. Calls AI to generate work adapted to the learner's needs (simplified language for ESL, visual descriptions for blind learners, structured format for neurodiverse). Returns structured JSON. Could be triggered by Muchinda when at-risk students are identified.

### Integration with Muchinda

- Extend `muchinda-class-report` to include a `personalised_recommendations` field per at-risk student, referencing their uploaded documents and suggesting specific interventions.

---

## Pillar 3: Student Feedback Portal (Post-Lesson Response)

**Purpose**: A private channel where students submit post-lesson reflections, challenges, and questions. Teachers receive these and can generate targeted support materials.

### Database

- New `student_feedback` table: `id`, `student_id`, `lesson_id`, `feedback_text`, `feedback_type` (challenge, question, reflection), `teacher_acknowledged`, `teacher_response`, `created_at`
- RLS: Students can INSERT/SELECT own feedback. Teachers can SELECT/UPDATE feedback for their lesson students. Admins full access.

### UI

- **Student side**: New "How did the lesson go?" card on Student Dashboard (post-lesson, time-windowed or always available). Simple form: select lesson, choose feedback type, text area. Emphasise privacy ("Only your teacher sees this").
- **Teacher side**: New "Student Feedback" section on Teacher Dashboard or Lessons page. Shows unacknowledged feedback with student name, lesson, and content. Teacher can:
  - Acknowledge/respond with a text note.
  - Click "Generate Support Material" which calls AI to create targeted exercises based on the student's specific challenge.
- Notification: When feedback is submitted, teacher gets a badge/indicator on their dashboard.

### Edge Function

- `generate-support-material/index.ts`: Takes feedback_id, fetches the student's feedback text, lesson materials, and student profile data. Generates a focused worksheet or explanation addressing the specific challenge. Returns structured content the teacher can review and share.

---

## Technical Summary


| Component       | Tables                 | Storage                        | Edge Functions               | Pages/Components               |
| --------------- | ---------------------- | ------------------------------ | ---------------------------- | ------------------------------ |
| Curriculum Repo | `curriculum_documents` | `curriculum_repository` bucket | `generate-from-curriculum`   | Admin tab + Teacher dialog     |
| Student Hub     | `student_documents`    | `student_documents` bucket     | `generate-personalised-work` | Admin tab + profile dialog     |
| Feedback Portal | `student_feedback`     | —                              | `generate-support-material`  | Student card + Teacher section |


### Build Order (recommended)

1. **Pillar 3 first** (Student Feedback Portal) — lowest complexity, highest immediate classroom value, no file storage needed.
2. **Pillar 1 second** (Curriculum Repository) — enables AI lesson generation, admin-facing so lower risk.
3. **Pillar 2 third** (Student Profile Hub) — most complex due to confidential document handling and multi-source aggregation, but builds on patterns from Pillars 1 and 3.

### Security Considerations

- Student documents marked `is_confidential` are admin-only by default (medical/IEP records).
- Student feedback is strictly private between student and their teacher.
- Curriculum documents are school-wide but admin-managed.
- All AI generation actions logged in `agent_actions` for audit trail.