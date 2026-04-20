import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  const startTime = Date.now();
  try {
    const { studentId, periodDays = 30, lessonIds } = await req.json();
    if (!studentId) {
      return new Response(JSON.stringify({ error: "studentId required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const lovableKey = Deno.env.get("LOVABLE_API_KEY")!;
    const supabase = createClient(supabaseUrl, serviceKey);

    // Authenticate caller
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const userClient = createClient(supabaseUrl, Deno.env.get("SUPABASE_ANON_KEY")!, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: userData } = await userClient.auth.getUser();
    const generatedBy = userData?.user?.id;
    if (!generatedBy) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const periodEnd = new Date();
    const periodStart = new Date();
    periodStart.setDate(periodStart.getDate() - periodDays);
    const startISO = periodStart.toISOString().split("T")[0];
    const endISO = periodEnd.toISOString().split("T")[0];

    // Student profile
    const { data: studentProfile } = await supabase
      .from("profiles")
      .select("full_name, email")
      .eq("id", studentId)
      .maybeSingle();
    const studentName = studentProfile?.full_name || studentProfile?.email || "Student";

    // Aggregate data
    const [attendance, progress, vocabulary, achievements, feedback, summaries, agentActions, assignments] =
      await Promise.all([
        supabase.from("lesson_attendance").select("lesson_id, session_date, duration_minutes")
          .eq("student_id", studentId).gte("session_date", startISO),
        supabase.from("student_progress").select("lesson_id, mark, comment, session_date")
          .eq("student_id", studentId).gte("session_date", startISO),
        supabase.from("student_vocabulary").select("term, definition, mastered, lesson_id")
          .eq("student_id", studentId),
        supabase.from("student_achievements").select("achievement_type, earned_at, metadata")
          .eq("student_id", studentId).gte("earned_at", periodStart.toISOString()),
        supabase.from("student_feedback").select("feedback_type, feedback_text, created_at, lesson_id")
          .eq("student_id", studentId).gte("created_at", periodStart.toISOString()),
        supabase.from("lesson_summaries").select("lesson_id, summary_json, created_at")
          .eq("student_id", studentId).gte("created_at", periodStart.toISOString()),
        supabase.from("agent_actions").select("agent_name, action_type, output_summary, created_at, impact_metric")
          .eq("target_user_id", studentId).gte("created_at", periodStart.toISOString()).limit(100),
        supabase.from("lesson_assignments").select("lesson_id").eq("student_id", studentId),
      ]);

    // Lesson titles
    const lessonIdSet = Array.from(new Set([
      ...(assignments.data?.map((a) => a.lesson_id) || []),
      ...(progress.data?.map((p) => p.lesson_id) || []),
    ]));
    const { data: lessons } = lessonIdSet.length
      ? await supabase.from("lessons").select("id, title, language").in("id", lessonIdSet)
      : { data: [] as any[] };
    const lessonMap = new Map((lessons || []).map((l: any) => [l.id, l]));

    // Aggregations
    const marks = (progress.data || []).filter((p) => p.mark !== null).map((p) => p.mark as number);
    const avgMark = marks.length ? Math.round(marks.reduce((a, b) => a + b, 0) / marks.length) : null;
    const attendedSessions = (attendance.data || []).filter((a) => (a.duration_minutes || 0) > 5).length;
    const totalSessions = (attendance.data || []).length;
    const attendanceRate = totalSessions ? Math.round((attendedSessions / totalSessions) * 100) : 0;
    const masteredVocab = (vocabulary.data || []).filter((v) => v.mastered).length;

    // Per-lesson average
    const perLesson: Record<string, { title: string; marks: number[] }> = {};
    for (const p of progress.data || []) {
      if (p.mark === null) continue;
      const t = (lessonMap.get(p.lesson_id) as any)?.title || "Lesson";
      if (!perLesson[p.lesson_id]) perLesson[p.lesson_id] = { title: t, marks: [] };
      perLesson[p.lesson_id].marks.push(p.mark as number);
    }
    const lessonAverages = Object.values(perLesson).map((l) => ({
      title: l.title,
      average: Math.round(l.marks.reduce((a, b) => a + b, 0) / l.marks.length),
    }));

    const stats = {
      studentName,
      periodDays,
      avgMark,
      attendanceRate,
      attendedSessions,
      totalSessions,
      lessonAverages,
      masteredVocab,
      vocabIntroduced: (vocabulary.data || []).length,
      achievementsCount: (achievements.data || []).length,
      achievements: (achievements.data || []).map((a) => a.achievement_type),
      feedback: (feedback.data || []).map((f) => ({ type: f.feedback_type, text: f.feedback_text })),
      comprehensionAlerts: (agentActions.data || []).filter(
        (a) => a.agent_name === "Nzwisiso" && a.action_type?.includes("alert"),
      ).length,
      lessonSummariesCount: (summaries.data || []).length,
    };

    // AI synthesis
    const aiPrompt = `You are Walifaki, an empathetic Southern African student-report writer. Produce a multi-domain performance report for ${studentName} based on the data below. Use clear, parent-friendly language. Be specific, encouraging, and actionable.

DATA (last ${periodDays} days):
${JSON.stringify(stats, null, 2)}

Return JSON via the provided tool with narratives for each domain, 3 strengths, 3 growth areas, and 3 actionable recommendations for parents.`;

    const aiResp = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${lovableKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          { role: "system", content: "You write warm, accurate, parent-facing student reports." },
          { role: "user", content: aiPrompt },
        ],
        tools: [{
          type: "function",
          function: {
            name: "submit_report",
            description: "Submit the structured student performance report",
            parameters: {
              type: "object",
              properties: {
                academic: { type: "string", description: "2-3 sentence narrative on academic performance" },
                attendance: { type: "string", description: "2-3 sentence narrative on attendance & engagement" },
                language_vocabulary: { type: "string", description: "2-3 sentence narrative on language & vocabulary" },
                comprehension: { type: "string", description: "2-3 sentence narrative on comprehension" },
                social_emotional: { type: "string", description: "2-3 sentence narrative on social-emotional / voice" },
                achievements: { type: "string", description: "2-3 sentence narrative on achievements" },
                strengths: { type: "array", items: { type: "string" }, minItems: 3, maxItems: 3 },
                growth_areas: { type: "array", items: { type: "string" }, minItems: 3, maxItems: 3 },
                parent_recommendations: { type: "array", items: { type: "string" }, minItems: 3, maxItems: 3 },
                overall_summary: { type: "string", description: "1-2 sentence overall summary" },
              },
              required: ["academic", "attendance", "language_vocabulary", "comprehension",
                "social_emotional", "achievements", "strengths", "growth_areas",
                "parent_recommendations", "overall_summary"],
              additionalProperties: false,
            },
          },
        }],
        tool_choice: { type: "function", function: { name: "submit_report" } },
      }),
    });

    if (!aiResp.ok) {
      const errText = await aiResp.text();
      console.error("AI gateway error:", aiResp.status, errText);
      if (aiResp.status === 429) {
        return new Response(JSON.stringify({ error: "Rate limit exceeded, please try again later." }), {
          status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (aiResp.status === 402) {
        return new Response(JSON.stringify({ error: "AI credits required. Add credits in Settings > Workspace > Usage." }), {
          status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      throw new Error(`AI gateway returned ${aiResp.status}`);
    }

    const aiJson = await aiResp.json();
    const toolCall = aiJson.choices?.[0]?.message?.tool_calls?.[0];
    if (!toolCall?.function?.arguments) throw new Error("AI did not return structured report");
    const narrative = JSON.parse(toolCall.function.arguments);

    const reportJson = {
      stats,
      narrative,
      generated_at: new Date().toISOString(),
    };

    // Persist draft
    const { data: inserted, error: insertErr } = await supabase
      .from("student_reports")
      .insert({
        student_id: studentId,
        generated_by: generatedBy,
        period_start: startISO,
        period_end: endISO,
        report_json: reportJson,
        teacher_narrative: narrative.overall_summary,
        teacher_recommendations: narrative.parent_recommendations.join("\n• "),
        status: "draft",
      })
      .select()
      .single();

    if (insertErr) throw insertErr;

    // Log agent action
    await supabase.from("agent_actions").insert({
      agent_name: "Walifaki",
      action_type: "generate_report",
      target_user_id: studentId,
      input_summary: `Period: ${periodDays}d, ${stats.totalSessions} sessions, ${marks.length} marks`,
      output_summary: `Generated ${reportJson.narrative.strengths.length}-strength report`,
      duration_ms: Date.now() - startTime,
      status: "completed",
      impact_metric: { reportId: inserted.id, avgMark, attendanceRate },
    });

    return new Response(JSON.stringify({ report: inserted }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err: any) {
    console.error("walifaki-generate-report error:", err);
    return new Response(JSON.stringify({ error: err.message || "Failed to generate report" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});