import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const LANG_NAMES: Record<string, string> = {
  sna: "Shona (chiShona)",
  nde: "Ndebele (isiNdebele)",
  zul: "isiZulu",
  xh: "isiXhosa",
  st: "Sesotho",
  tn: "Setswana",
  af: "Afrikaans",
  swh: "Swahili (Kiswahili)",
  bem: "Bemba",
  en: "English",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  const startTime = Date.now();
  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  );

  try {
    const { reportId, targetLanguage } = await req.json();
    if (!reportId || !targetLanguage) {
      return new Response(JSON.stringify({ error: "reportId and targetLanguage required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const langName = LANG_NAMES[targetLanguage] || targetLanguage;
    const lovableApiKey = Deno.env.get("LOVABLE_API_KEY");
    if (!lovableApiKey) throw new Error("LOVABLE_API_KEY not configured");

    // Fetch the report
    const { data: report, error: reportErr } = await supabase
      .from("student_reports")
      .select("*")
      .eq("id", reportId)
      .maybeSingle();

    if (reportErr || !report) throw new Error("Report not found");

    const reportJson = report.report_json as any;
    const narrative = reportJson?.narrative || {};

    // Cache check: translation already in report_json.translations[targetLanguage]?
    if (reportJson?.translations?.[targetLanguage]) {
      return new Response(
        JSON.stringify({
          success: true,
          cached: true,
          language_code: targetLanguage,
          translation: reportJson.translations[targetLanguage],
        }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    // Build payload to translate
    const toTranslate = {
      academic: narrative.academic || "",
      attendance: narrative.attendance || "",
      language_vocabulary: narrative.language_vocabulary || "",
      comprehension: narrative.comprehension || "",
      social_emotional: narrative.social_emotional || "",
      achievements: narrative.achievements || "",
      overall_summary: narrative.overall_summary || "",
      strengths: narrative.strengths || [],
      growth_areas: narrative.growth_areas || [],
      parent_recommendations: narrative.parent_recommendations || [],
      teacher_narrative: report.teacher_narrative || "",
      teacher_recommendations: report.teacher_recommendations || "",
    };

    const systemPrompt = `You are Rurimi, a cultural language intelligence agent for TandemLearn — translating school performance reports into ${langName} for parents and guardians in Southern Africa.

Rules:
- Translate ALL provided fields into ${langName}.
- Preserve meaning, tone, and warmth — these reports go to parents.
- Use natural, everyday ${langName} a parent without formal schooling can understand.
- Keep numbers, percentages, dates, and proper nouns (lesson names, subject titles, the student's name) as-is.
- Where direct equivalents are missing, use a culturally familiar analogy.
- Lists must remain lists with the same number of items.
- Empty strings and empty arrays must remain empty.

You MUST call the translate_report function with your complete translation.`;

    const aiResp = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${lovableApiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          { role: "system", content: systemPrompt },
          {
            role: "user",
            content: `Translate this performance report into ${langName}:\n\n${JSON.stringify(toTranslate, null, 2)}`,
          },
        ],
        tools: [
          {
            type: "function",
            function: {
              name: "translate_report",
              description: `Return the report translated into ${langName}.`,
              parameters: {
                type: "object",
                properties: {
                  academic: { type: "string" },
                  attendance: { type: "string" },
                  language_vocabulary: { type: "string" },
                  comprehension: { type: "string" },
                  social_emotional: { type: "string" },
                  achievements: { type: "string" },
                  overall_summary: { type: "string" },
                  strengths: { type: "array", items: { type: "string" } },
                  growth_areas: { type: "array", items: { type: "string" } },
                  parent_recommendations: { type: "array", items: { type: "string" } },
                  teacher_narrative: { type: "string" },
                  teacher_recommendations: { type: "string" },
                },
                required: [
                  "academic", "attendance", "language_vocabulary", "comprehension",
                  "social_emotional", "achievements", "overall_summary",
                  "strengths", "growth_areas", "parent_recommendations",
                  "teacher_narrative", "teacher_recommendations",
                ],
              },
            },
          },
        ],
        tool_choice: { type: "function", function: { name: "translate_report" } },
      }),
    });

    if (!aiResp.ok) {
      if (aiResp.status === 429) {
        return new Response(JSON.stringify({ error: "Rate limited, please try again shortly." }), {
          status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (aiResp.status === 402) {
        return new Response(JSON.stringify({ error: "AI credits exhausted. Add funds to continue translating." }), {
          status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const errText = await aiResp.text();
      throw new Error(`AI gateway error ${aiResp.status}: ${errText}`);
    }

    const aiData = await aiResp.json();
    const toolCall = aiData.choices?.[0]?.message?.tool_calls?.[0];
    if (!toolCall?.function?.arguments) throw new Error("No translation returned by AI");

    const translation = JSON.parse(toolCall.function.arguments);

    // Persist the translation back into report_json.translations[lang]
    const updatedJson = {
      ...reportJson,
      translations: {
        ...(reportJson?.translations || {}),
        [targetLanguage]: translation,
      },
    };

    await supabase
      .from("student_reports")
      .update({ report_json: updatedJson })
      .eq("id", reportId);

    // Audit log under Rurimi (the language intelligence agent doing the work)
    await supabase.from("agent_actions").insert({
      agent_name: "Rurimi",
      action_type: "report_translation",
      status: "completed",
      duration_ms: Date.now() - startTime,
      target_user_id: report.student_id,
      input_summary: `Translated Walifaki report ${reportId} into ${langName}`,
      output_summary: `Report available in ${langName} for parent/guardian`,
      impact_metric: {
        report_id: reportId,
        language: targetLanguage,
        fields_translated: Object.keys(translation).length,
      },
    });

    return new Response(
      JSON.stringify({
        success: true,
        cached: false,
        language_code: targetLanguage,
        translation,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  } catch (error) {
    console.error("[Walifaki Translate] Error:", error);
    try {
      await supabase.from("agent_actions").insert({
        agent_name: "Rurimi",
        action_type: "report_translation",
        status: "failed",
        duration_ms: Date.now() - startTime,
        error_message: error instanceof Error ? error.message : "Unknown error",
      });
    } catch {}
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }
});