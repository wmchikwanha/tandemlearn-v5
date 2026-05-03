import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Sparkles, Loader2, Save, CheckCircle, Share2, Download, MessageCircle, FileText,
  Languages,
} from "lucide-react";
import { StudentReportView, type StudentReport } from "./StudentReportView";
import { ReportsHistoryList } from "./ReportsHistoryList";
import { exportStudentReportPDF } from "@/utils/studentReportPDF";

interface Props {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  studentId: string;
  studentName: string;
}

const LANGUAGE_OPTIONS: { code: string; label: string }[] = [
  { code: "en", label: "English (original)" },
  { code: "sna", label: "Shona (chiShona)" },
  { code: "nde", label: "Ndebele (isiNdebele)" },
  { code: "zul", label: "isiZulu" },
  { code: "xh", label: "isiXhosa" },
  { code: "st", label: "Sesotho" },
  { code: "tn", label: "Setswana" },
  { code: "af", label: "Afrikaans" },
  { code: "swh", label: "Swahili" },
  { code: "bem", label: "Bemba" },
];

export const StudentReportGenerator = ({ open, onOpenChange, studentId, studentName }: Props) => {
  const { toast } = useToast();
  const [periodDays, setPeriodDays] = useState("30");
  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [report, setReport] = useState<StudentReport | null>(null);
  const [teacherNarrative, setTeacherNarrative] = useState("");
  const [teacherRecommendations, setTeacherRecommendations] = useState("");
  const [refreshHistory, setRefreshHistory] = useState(0);
  const [tab, setTab] = useState("generate");
  const [viewLanguage, setViewLanguage] = useState("en");
  const [translating, setTranslating] = useState(false);

  useEffect(() => {
    if (!open) {
      setReport(null);
      setTeacherNarrative("");
      setTeacherRecommendations("");
      setTab("generate");
      setViewLanguage("en");
    }
  }, [open]);

  const handleGenerate = async () => {
    setGenerating(true);
    try {
      const { data, error } = await supabase.functions.invoke("walifaki-generate-report", {
        body: { studentId, periodDays: parseInt(periodDays) },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      setReport(data.report);
      setTeacherNarrative(data.report.teacher_narrative || "");
      setTeacherRecommendations(data.report.teacher_recommendations || "");
      setRefreshHistory((k) => k + 1);
      toast({ title: "Report generated", description: "Walifaki has drafted the report." });
    } catch (err: any) {
      toast({ title: "Generation failed", description: err.message, variant: "destructive" });
    } finally {
      setGenerating(false);
    }
  };

  const updateReport = async (updates: Record<string, any>) => {
    if (!report) return null;
    setSaving(true);
    try {
      const { data, error } = await supabase
        .from("student_reports")
        .update(updates as never)
        .eq("id", report.id)
        .select()
        .single();
      if (error) throw error;
      setReport(data as any);
      setRefreshHistory((k) => k + 1);
      return data;
    } catch (err: any) {
      toast({ title: "Save failed", description: err.message, variant: "destructive" });
      return null;
    } finally {
      setSaving(false);
    }
  };

  const handleSaveDraft = async () => {
    const r = await updateReport({
      teacher_narrative: teacherNarrative,
      teacher_recommendations: teacherRecommendations,
    });
    if (r) toast({ title: "Draft saved" });
  };

  const handleFinalise = async () => {
    const r = await updateReport({
      teacher_narrative: teacherNarrative,
      teacher_recommendations: teacherRecommendations,
      status: "finalised",
    });
    if (r) toast({ title: "Report finalised", description: "Student can now view this report." });
  };

  const handleShareGuardian = async () => {
    const r = await updateReport({
      teacher_narrative: teacherNarrative,
      teacher_recommendations: teacherRecommendations,
      status: "shared",
      shared_with_guardian_at: new Date().toISOString(),
    });
    if (r) toast({ title: "Shared with guardian", description: "Visible via the Guardian Portal." });
  };

  const handleWhatsApp = async () => {
    if (!report) return;
    // Find guardian access code
    const { data: code } = await supabase
      .from("guardian_access_codes")
      .select("access_code")
      .eq("student_id", studentId)
      .eq("is_active", true)
      .maybeSingle();

    const updates: Record<string, any> = {
      teacher_narrative: teacherNarrative,
      teacher_recommendations: teacherRecommendations,
      status: "shared",
      shared_via_whatsapp_at: new Date().toISOString(),
    };
    if (report.status !== "shared") updates.shared_with_guardian_at = new Date().toISOString();
    await updateReport(updates);

    const url = code
      ? `${window.location.origin}/guardian?code=${code.access_code}#report-${report.id}`
      : `${window.location.origin}/guardian`;
    const message = `📋 *${studentName}'s Performance Report*\n\nView the latest report from your child's teacher:\n${url}${code ? "" : "\n\n_Ask the teacher for your access code._"}\n\n_Sent from TandemLearn_`;
    window.open(`https://wa.me/?text=${encodeURIComponent(message)}`, "_blank");
  };

  const handleDownload = () => {
    if (!report) return;
    exportStudentReportPDF({
      ...report,
      teacher_narrative: teacherNarrative,
      teacher_recommendations: teacherRecommendations,
    });
  };

  const handleTranslate = async (lang: string) => {
    setViewLanguage(lang);
    if (!report || lang === "en") return;
    if (report.report_json?.translations?.[lang]) return; // already cached

    setTranslating(true);
    try {
      // Persist any unsaved teacher edits so the translation includes them
      if (
        teacherNarrative !== (report.teacher_narrative || "") ||
        teacherRecommendations !== (report.teacher_recommendations || "")
      ) {
        await updateReport({
          teacher_narrative: teacherNarrative,
          teacher_recommendations: teacherRecommendations,
        });
      }

      const { data, error } = await supabase.functions.invoke("walifaki-translate-report", {
        body: { reportId: report.id, targetLanguage: lang },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);

      // Refetch the report to pick up the new translations
      const { data: refreshed } = await supabase
        .from("student_reports")
        .select("*")
        .eq("id", report.id)
        .maybeSingle();
      if (refreshed) setReport(refreshed as any);

      toast({
        title: data?.cached ? "Translation loaded" : "Translation ready",
        description: `Report now available in ${LANGUAGE_OPTIONS.find(l => l.code === lang)?.label}.`,
      });
    } catch (err: any) {
      toast({ title: "Translation failed", description: err.message, variant: "destructive" });
      setViewLanguage("en");
    } finally {
      setTranslating(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-primary" />
            Performance Report — {studentName}
          </DialogTitle>
        </DialogHeader>

        <Tabs value={tab} onValueChange={setTab}>
          <TabsList className="grid grid-cols-2 w-full">
            <TabsTrigger value="generate">Generate / Edit</TabsTrigger>
            <TabsTrigger value="history">History</TabsTrigger>
          </TabsList>

          <TabsContent value="generate" className="space-y-4 mt-4">
            {!report && (
              <div className="space-y-3">
                <p className="text-sm text-muted-foreground">
                  Walifaki will compile a multi-domain report blending academics, attendance, vocabulary, comprehension, feedback, and achievements.
                </p>
                <div className="flex gap-3 items-end">
                  <div className="flex-1">
                    <Label className="text-xs">Period</Label>
                    <Select value={periodDays} onValueChange={setPeriodDays}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="7">Last 7 days</SelectItem>
                        <SelectItem value="14">Last 14 days</SelectItem>
                        <SelectItem value="30">Last 30 days</SelectItem>
                        <SelectItem value="60">Last 60 days</SelectItem>
                        <SelectItem value="90">Last 90 days (term)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <Button onClick={handleGenerate} disabled={generating}>
                    {generating ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Sparkles className="h-4 w-4 mr-2" />}
                    Generate Report
                  </Button>
                </div>
              </div>
            )}

            {report && (
              <>
                <div className="flex items-center justify-between gap-3 p-3 rounded-lg bg-muted/40">
                  <div className="flex items-center gap-2 text-sm">
                    <Languages className="h-4 w-4 text-primary" />
                    <span className="font-medium">View in</span>
                    <span className="text-xs text-muted-foreground">(Rurimi)</span>
                  </div>
                  <div className="flex items-center gap-2">
                    {translating && <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />}
                    <Select value={viewLanguage} onValueChange={handleTranslate} disabled={translating}>
                      <SelectTrigger className="w-[200px] h-8 text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {LANGUAGE_OPTIONS.map((l) => (
                          <SelectItem key={l.code} value={l.code} className="text-xs">
                            {l.label}
                            {report.report_json?.translations?.[l.code] && l.code !== "en" && " ✓"}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <StudentReportView
                  report={{
                    ...report,
                    teacher_narrative: teacherNarrative,
                    teacher_recommendations: teacherRecommendations,
                  }}
                  translationLanguage={viewLanguage}
                />

                <div className="space-y-3 border-t pt-4">
                  <div>
                    <Label className="text-xs">Teacher's Note (editable)</Label>
                    <Textarea
                      value={teacherNarrative}
                      onChange={(e) => setTeacherNarrative(e.target.value)}
                      rows={3}
                      placeholder="Add your personal observations..."
                    />
                  </div>
                  <div>
                    <Label className="text-xs">Teacher's Recommendations (editable)</Label>
                    <Textarea
                      value={teacherRecommendations}
                      onChange={(e) => setTeacherRecommendations(e.target.value)}
                      rows={3}
                      placeholder="Specific actions for parents to support the learner..."
                    />
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 border-t pt-4">
                  <Button variant="outline" size="sm" onClick={handleSaveDraft} disabled={saving}>
                    <Save className="h-4 w-4 mr-2" />Save Draft
                  </Button>
                  <Button variant="outline" size="sm" onClick={handleFinalise} disabled={saving}>
                    <CheckCircle className="h-4 w-4 mr-2" />Finalise
                  </Button>
                  <Button variant="outline" size="sm" onClick={handleShareGuardian} disabled={saving}>
                    <Share2 className="h-4 w-4 mr-2" />Share with Guardian
                  </Button>
                  <Button variant="outline" size="sm" onClick={handleDownload}>
                    <Download className="h-4 w-4 mr-2" />Download PDF
                  </Button>
                  <Button
                    variant="outline" size="sm" onClick={handleWhatsApp}
                    className="text-green-600 hover:text-green-700"
                  >
                    <MessageCircle className="h-4 w-4 mr-2" />Send via WhatsApp
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => { setReport(null); }}>
                    <FileText className="h-4 w-4 mr-2" />New Report
                  </Button>
                </div>
              </>
            )}
          </TabsContent>

          <TabsContent value="history" className="mt-4">
            <ReportsHistoryList
              studentId={studentId}
              refreshKey={refreshHistory}
              onView={(r) => {
                setReport(r);
                setTeacherNarrative(r.teacher_narrative || "");
                setTeacherRecommendations(r.teacher_recommendations || "");
                setTab("generate");
              }}
            />
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
};