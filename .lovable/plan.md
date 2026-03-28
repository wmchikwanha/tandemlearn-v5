

# Agentic Architecture for TandemLearn™ — Grant-Ready Vision

## The Strategic Insight

You've already built Nzwisiso as proof that your architecture works: unstructured voice → structured clinical output, multilingual, culturally sensitive, AI-governed. TandemLearn needs the **same philosophical spine** applied to education: unstructured classroom interaction → structured learning outcomes, in local languages, with cultural intelligence that Western edtech cannot replicate.

The grant argument writes itself: **"We already proved this works in mental health (Nzwisiso). Now we're applying the same architecture to education — the other pillar of human development that sub-Saharan Africa is underserved in."**

---

## What "Agentic" Means Here (Not Buzzword — Functional)

Today TandemLearn is **reactive**: teacher broadcasts → student receives → student manually requests AI summary. The shift is to **proactive AI agents** that observe, adapt, and act autonomously within the classroom flow.

```text
CURRENT (Manual/CRUD)              AGENTIC (Autonomous)
─────────────────────              ────────────────────
Teacher uploads material    →   Agent pre-reads material, generates 
                                vocabulary preview for students BEFORE class

Teacher broadcasts          →   Agent monitors comprehension signals in 
                                real-time (emoji reactions, silence patterns)

Student requests summary    →   Agent auto-generates summary at lesson end,
                                pushes to student with personalized gaps

Teacher grades manually     →   Agent identifies struggling students from
                                participation patterns, alerts teacher

One language fits all       →   Agent detects student's dialect preference,
                                adapts vocabulary definitions accordingly
```

---

## Five Agentic Capabilities (Phased)

### Agent 1: "Mwalimu" — The Preparation Agent
**Before class starts**, this agent:
- Pre-scans uploaded lesson materials
- Generates a **vocabulary preview** with simplified definitions in the student's preferred language
- Creates a **pre-lesson briefing card** on the student dashboard: "Today you'll learn about photosynthesis. Here are 5 words to know before class starts."
- For deaf students: maps key terms to sign language references

**Grant narrative**: "No student walks into a classroom cold. The AI prepares them in their language."

**Technical**: Edge function triggered when teacher uploads material or 30 mins before scheduled lesson. Uses existing `lesson_materials` + `student_vocabulary` tables.

### Agent 2: "Nzwisiso Edu" — The Comprehension Monitor
**During live sessions**, this agent:
- Analyzes transcript flow for complexity spikes (sentence length, vocabulary level)
- Auto-generates **inline simplifications** when complex language is detected
- Tracks student engagement signals (hand raises, emoji reactions, silence)
- Sends **teacher-side alerts**: "3 students haven't interacted in 8 minutes" or "Vocabulary complexity jumped — consider pausing"

**Grant narrative**: "The AI watches what the teacher cannot — 30 students' comprehension simultaneously."

**Technical**: Lightweight client-side analysis of transcript chunks + periodic edge function calls for complexity scoring. No new tables needed — uses existing `session_participants` + `live_transcription`.

### Agent 3: "Chidzidzo" — The Post-Lesson Agent
**After class ends**, this agent autonomously:
- Generates the lesson summary (already built — but now **auto-triggered**, not manual)
- Identifies **knowledge gaps** by comparing lesson vocabulary against student's word bank mastery
- Creates **personalized revision cards** highlighting what THIS student likely missed
- Pushes a notification: "Your lesson summary is ready. You have 3 new words to learn."

**Grant narrative**: "Every student gets a personal tutor that knows what they missed."

**Technical**: Trigger on session end (when `is_active` flips to false). Edge function chains: summary → gap analysis → notification. Uses existing `lesson_summaries`, `student_vocabulary`, `push_subscriptions`.

### Agent 4: "Rurimi" — The Language Intelligence Agent
**Continuously**, this agent:
- Maintains a **Southern African dialect glossary** that maps standard English educational terms to local equivalents (Shona idioms, Ndebele expressions, Zulu educational vocabulary)
- When generating summaries or vocabulary, automatically produces **parallel definitions** in the student's selected language
- Future: processes ZSL sub-dialect variations (Harare ZSL vs Bulawayo ZSL)

**Grant narrative**: "Built FROM Africa, not retrofitted FOR Africa. The same cultural sensitivity layer proven in clinical mental health (Nzwisiso) now applied to education."

**Technical**: New `dialect_glossary` table (term, language_code, cultural_definition, usage_context). Edge function layer that wraps all AI calls with dialect context injection. Extends existing `LanguageContext`.

### Agent 5: "Muchinda" — The Teacher Intelligence Agent
**For teachers**, this agent:
- Generates **weekly class intelligence reports**: attendance trends, vocabulary mastery rates, engagement patterns
- Identifies **at-risk students** based on declining participation, missed sessions, low vocabulary mastery
- Suggests **lesson plan adjustments**: "Your class struggled with fractions vocabulary. Consider revisiting before advancing."

**Grant narrative**: "Teachers in understaffed schools get AI-powered classroom intelligence that wealthy schools achieve with 3 teaching assistants."

**Technical**: Scheduled edge function (or on-demand from teacher dashboard). Aggregates from `lesson_attendance`, `student_achievements`, `student_vocabulary`, `student_progress`.

---

## Database Changes

| Table | Purpose |
|-------|---------|
| `agent_actions` | Logs every autonomous action (audit trail for grants) |
| `dialect_glossary` | Cultural term mappings per language |
| `student_learning_profile` | Aggregated per-student intelligence (preferred language, vocabulary level, engagement pattern) |
| `pre_lesson_briefings` | Cached preparation cards |

---

## What Makes This Grant-Compelling

1. **Proven architecture**: Same voice→structured-output→culturally-adapted pipeline as Nzwisiso (health), now applied to education
2. **Not retrofitted**: Built ground-up for Southern African languages, not a translation layer on English
3. **Agent autonomy with governance**: AI suggests, teacher/student decides (same principle as Nzwisiso's "AI suggests, clinician decides")
4. **Measurable impact**: Every agent action is logged — grant reports write themselves from `agent_actions`
5. **Progressive language expansion**: Zimbabwe-first (Shona, Ndebele, ZSL), then Zulu, Swahili, Bemba — same architecture, new glossary entries

---

## Recommended Build Order

| Phase | Agent | Timeline | Grant Impact |
|-------|-------|----------|-------------|
| **Phase 1** | Chidzidzo (post-lesson auto-summary) | 1-2 weeks | Demonstrates autonomous AI acting on student's behalf |
| **Phase 2** | Mwalimu (preparation agent) | 2-3 weeks | Shows proactive, not reactive, AI |
| **Phase 3** | Rurimi (language intelligence) | 3-4 weeks | The Africa differentiator — no competitor has this |
| **Phase 4** | Muchinda (teacher intelligence) | 2-3 weeks | Institutional value — schools buy this |
| **Phase 5** | Nzwisiso Edu (live comprehension) | 4-6 weeks | The hardest but most impressive for demos |

---

## Immediate Next Step

I recommend we start with **Phase 1: Chidzidzo** — converting the existing manual AI summary into an autonomous agent that fires when a lesson ends. This is the lowest-effort, highest-visibility change: the student opens their dashboard after class and the summary is already waiting. No button press needed. That single shift from "request AI" to "AI already acted" is the entire agentic thesis in one feature.

Shall I proceed with the detailed implementation plan for Phase 1, or do you want to discuss the overall architecture further first?

