import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  GraduationCap, Calendar, Languages, Brain, Heart, Trophy,
  TrendingUp, TrendingDown, Lightbulb, MessageSquare,
} from "lucide-react";

export interface ReportNarrative {
  academic: string;
  attendance: string;
  language_vocabulary: string;
  comprehension: string;
  social_emotional: string;
  achievements: string;
  strengths: string[];
  growth_areas: string[];
  parent_recommendations: string[];
  overall_summary: string;
}

export interface ReportStats {
  studentName: string;
  periodDays: number;
  avgMark: number | null;
  attendanceRate: number;
  attendedSessions: number;
  totalSessions: number;
  lessonAverages: { title: string; average: number }[];
  masteredVocab: number;
  vocabIntroduced: number;
  achievementsCount: number;
  achievements: string[];
  comprehensionAlerts: number;
}

export interface StudentReport {
  id: string;
  student_id: string;
  period_start: string;
  period_end: string;
  status: string;
  teacher_narrative: string | null;
  teacher_recommendations: string | null;
  report_json: {
    stats: ReportStats;
    narrative: ReportNarrative;
    generated_at: string;
    translations?: Record<string, Partial<ReportNarrative> & {
      teacher_narrative?: string;
      teacher_recommendations?: string;
    }>;
  };
  created_at: string;
}

interface Props {
  report: StudentReport;
  /** Optional: render the report with a translated narrative overlay (Rurimi). */
  translationLanguage?: string;
}

export const StudentReportView = ({ report, translationLanguage }: Props) => {
  const { stats } = report.report_json;
  const baseNarrative = report.report_json.narrative;
  const translation =
    translationLanguage && translationLanguage !== "en"
      ? report.report_json.translations?.[translationLanguage]
      : undefined;

  // Merge translated fields over the base English narrative
  const narrative: ReportNarrative = {
    ...baseNarrative,
    ...(translation
      ? {
          academic: translation.academic ?? baseNarrative.academic,
          attendance: translation.attendance ?? baseNarrative.attendance,
          language_vocabulary:
            translation.language_vocabulary ?? baseNarrative.language_vocabulary,
          comprehension: translation.comprehension ?? baseNarrative.comprehension,
          social_emotional:
            translation.social_emotional ?? baseNarrative.social_emotional,
          achievements: translation.achievements ?? baseNarrative.achievements,
          overall_summary:
            translation.overall_summary ?? baseNarrative.overall_summary,
          strengths: translation.strengths ?? baseNarrative.strengths,
          growth_areas: translation.growth_areas ?? baseNarrative.growth_areas,
          parent_recommendations:
            translation.parent_recommendations ?? baseNarrative.parent_recommendations,
        }
      : {}),
  };

  const teacherNarrative =
    translation?.teacher_narrative ?? report.teacher_narrative;
  const teacherRecommendations =
    translation?.teacher_recommendations ?? report.teacher_recommendations;

  const fmtDate = (d: string) =>
    new Date(d).toLocaleDateString("en-ZA", { day: "numeric", month: "short", year: "numeric" });

  const Section = ({ icon: Icon, title, narrativeText, children }: any) => (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base flex items-center gap-2">
          <Icon className="h-4 w-4 text-primary" />
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {children}
        <p className="text-sm text-foreground/80 leading-relaxed">{narrativeText}</p>
      </CardContent>
    </Card>
  );

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="text-center pb-4 border-b">
        <h2 className="text-2xl font-bold">{stats.studentName}</h2>
        <p className="text-sm text-muted-foreground">
          Performance Report · {fmtDate(report.period_start)} – {fmtDate(report.period_end)}
        </p>
        <Badge variant="outline" className="mt-2 capitalize">{report.status}</Badge>
      </div>

      {/* Overall summary */}
      {narrative.overall_summary && (
        <Card className="border-primary/30 bg-primary/5">
          <CardContent className="pt-6">
            <p className="text-sm italic">{narrative.overall_summary}</p>
          </CardContent>
        </Card>
      )}

      <Section icon={GraduationCap} title="Academic Performance" narrativeText={narrative.academic}>
        <div className="grid grid-cols-2 gap-3">
          <div className="p-3 rounded-lg bg-muted/50">
            <p className="text-xs text-muted-foreground">Average Mark</p>
            <p className="text-2xl font-bold">{stats.avgMark !== null ? `${stats.avgMark}%` : "—"}</p>
          </div>
          <div className="p-3 rounded-lg bg-muted/50">
            <p className="text-xs text-muted-foreground">Lessons Assessed</p>
            <p className="text-2xl font-bold">{stats.lessonAverages.length}</p>
          </div>
        </div>
        {stats.lessonAverages.length > 0 && (
          <div className="space-y-1">
            {stats.lessonAverages.map((l) => (
              <div key={l.title} className="flex items-center justify-between text-sm">
                <span>{l.title}</span>
                <Badge variant={l.average >= 75 ? "default" : l.average >= 50 ? "secondary" : "destructive"}>
                  {l.average}%
                </Badge>
              </div>
            ))}
          </div>
        )}
      </Section>

      <Section icon={Calendar} title="Attendance & Engagement" narrativeText={narrative.attendance}>
        <div className="grid grid-cols-2 gap-3">
          <div className="p-3 rounded-lg bg-muted/50">
            <p className="text-xs text-muted-foreground">Attendance Rate</p>
            <p className="text-2xl font-bold">{stats.attendanceRate}%</p>
          </div>
          <div className="p-3 rounded-lg bg-muted/50">
            <p className="text-xs text-muted-foreground">Sessions Attended</p>
            <p className="text-2xl font-bold">{stats.attendedSessions} / {stats.totalSessions}</p>
          </div>
        </div>
      </Section>

      <Section icon={Languages} title="Language & Vocabulary" narrativeText={narrative.language_vocabulary}>
        <div className="grid grid-cols-2 gap-3">
          <div className="p-3 rounded-lg bg-muted/50">
            <p className="text-xs text-muted-foreground">Terms Mastered</p>
            <p className="text-2xl font-bold">{stats.masteredVocab}</p>
          </div>
          <div className="p-3 rounded-lg bg-muted/50">
            <p className="text-xs text-muted-foreground">Terms Introduced</p>
            <p className="text-2xl font-bold">{stats.vocabIntroduced}</p>
          </div>
        </div>
      </Section>

      <Section icon={Brain} title="Comprehension" narrativeText={narrative.comprehension}>
        <p className="text-sm text-muted-foreground">
          {stats.comprehensionAlerts > 0
            ? `${stats.comprehensionAlerts} comprehension alert(s) flagged during the period.`
            : "No comprehension difficulties flagged during the period."}
        </p>
      </Section>

      <Section icon={Heart} title="Social-Emotional & Voice" narrativeText={narrative.social_emotional} />

      <Section icon={Trophy} title="Achievements" narrativeText={narrative.achievements}>
        {stats.achievements.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {stats.achievements.map((a, i) => (
              <Badge key={i} variant="secondary">{a.replace(/_/g, " ")}</Badge>
            ))}
          </div>
        )}
      </Section>

      {/* Strengths & Growth */}
      <div className="grid md:grid-cols-2 gap-4">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-green-600" />
              Strengths
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2 text-sm">
              {narrative.strengths.map((s, i) => (
                <li key={i} className="flex gap-2"><span className="text-green-600">•</span>{s}</li>
              ))}
            </ul>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <TrendingDown className="h-4 w-4 text-amber-600" />
              Areas for Growth
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2 text-sm">
              {narrative.growth_areas.map((g, i) => (
                <li key={i} className="flex gap-2"><span className="text-amber-600">•</span>{g}</li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </div>

      {/* Recommendations */}
      <Card className="border-primary/30">
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <Lightbulb className="h-4 w-4 text-primary" />
            Recommendations for Parents
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="space-y-2 text-sm">
            {narrative.parent_recommendations.map((r, i) => (
              <li key={i} className="flex gap-2"><span className="text-primary">→</span>{r}</li>
            ))}
          </ul>
        </CardContent>
      </Card>

      {/* Teacher narrative */}
      {(teacherNarrative || teacherRecommendations) && (
        <Card className="bg-muted/30">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <MessageSquare className="h-4 w-4" />
              Teacher's Note
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {teacherNarrative && (
              <p className="text-sm whitespace-pre-wrap">{teacherNarrative}</p>
            )}
            {teacherRecommendations && (
              <div>
                <p className="text-xs font-medium text-muted-foreground mb-1">Recommendations</p>
                <p className="text-sm whitespace-pre-wrap">{teacherRecommendations}</p>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
};