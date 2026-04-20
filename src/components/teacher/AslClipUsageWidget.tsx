import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Hand, Hash, Info, Sparkles } from "lucide-react";

interface Props {
  teacherId: string;
}

interface ClipRow {
  word: string;
  source?: string;
  license?: string;
  fingerspelled: boolean;
  plays: number;
}

interface LessonRow {
  lessonId: string;
  title: string;
  totalPlays: number;
  fingerspelledPlays: number;
}

interface ActionRecord {
  lesson_id: string | null;
  impact_metric: any;
}

export const AslClipUsageWidget = ({ teacherId }: Props) => {
  const [topClips, setTopClips] = useState<ClipRow[]>([]);
  const [perLesson, setPerLesson] = useState<LessonRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [totalPlays, setTotalPlays] = useState(0);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        // Get teacher's lessons
        const { data: lessons } = await supabase
          .from("lessons")
          .select("id, title")
          .eq("teacher_id", teacherId);

        const lessonMap = new Map<string, string>();
        (lessons ?? []).forEach((l: any) => lessonMap.set(l.id, l.title));
        const lessonIds = Array.from(lessonMap.keys());

        if (lessonIds.length === 0) {
          setTopClips([]);
          setPerLesson([]);
          setTotalPlays(0);
          setLoading(false);
          return;
        }

        // Last 30 days of asl-bridge actions
        const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
        const { data: actions } = await supabase
          .from("agent_actions")
          .select("lesson_id, impact_metric")
          .eq("agent_name", "asl-bridge")
          .eq("action_type", "clip_playback_batch")
          .in("lesson_id", lessonIds)
          .gte("created_at", since);

        const clipAgg = new Map<string, ClipRow>();
        const lessonAgg = new Map<string, LessonRow>();
        let total = 0;

        (actions as ActionRecord[] | null)?.forEach((a) => {
          const im = a.impact_metric ?? {};
          const clips: any[] = Array.isArray(im.clips) ? im.clips : [];
          const lessonId = a.lesson_id ?? "";

          clips.forEach((c) => {
            const word = String(c.word ?? "").trim();
            if (!word) return;
            const plays = Number(c.plays ?? 0);
            const key = `${word}::${c.fingerspelled ? "1" : "0"}`;
            const existing = clipAgg.get(key);
            if (existing) {
              existing.plays += plays;
            } else {
              clipAgg.set(key, {
                word,
                source: c.source,
                license: c.license,
                fingerspelled: !!c.fingerspelled,
                plays,
              });
            }
            total += plays;

            if (lessonId && lessonMap.has(lessonId)) {
              const lr = lessonAgg.get(lessonId) ?? {
                lessonId,
                title: lessonMap.get(lessonId) ?? "Lesson",
                totalPlays: 0,
                fingerspelledPlays: 0,
              };
              lr.totalPlays += plays;
              if (c.fingerspelled) lr.fingerspelledPlays += plays;
              lessonAgg.set(lessonId, lr);
            }
          });
        });

        setTopClips(
          Array.from(clipAgg.values())
            .sort((a, b) => b.plays - a.plays)
            .slice(0, 10)
        );
        setPerLesson(
          Array.from(lessonAgg.values()).sort((a, b) => b.totalPlays - a.totalPlays)
        );
        setTotalPlays(total);
      } catch (e) {
        console.error("[AslClipUsageWidget] load failed", e);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [teacherId]);

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-primary" />
            <CardTitle>ASL Clip Usage</CardTitle>
          </div>
          <Badge variant="outline">{totalPlays.toLocaleString()} plays · last 30d</Badge>
        </div>
        <CardDescription>
          Top signs students saw and how often the avatar had to fingerspell because no whole-word clip was available.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="text-sm text-muted-foreground py-6 text-center">Loading clip usage…</div>
        ) : totalPlays === 0 ? (
          <div className="text-sm text-muted-foreground py-6 text-center">
            No ASL playback recorded yet. Once students use the ASL Bridge avatar in your lessons, top clips will appear here.
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2">
            {/* Top clips */}
            <div>
              <h4 className="text-sm font-semibold mb-3 flex items-center gap-2">
                <Hash className="h-4 w-4 text-muted-foreground" />
                Top 10 most-played signs
              </h4>
              <ol className="space-y-2">
                {topClips.map((c, i) => (
                  <li
                    key={`${c.word}-${c.fingerspelled}`}
                    className="flex items-center justify-between gap-2 rounded-md border bg-muted/30 px-3 py-2"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-xs font-mono text-muted-foreground w-5 shrink-0">{i + 1}.</span>
                      <span className="font-medium truncate">{c.word}</span>
                      {c.fingerspelled ? (
                        <Badge variant="secondary" className="gap-1 shrink-0">
                          <Hand className="h-3 w-3" />
                          fingerspelled
                        </Badge>
                      ) : (
                        <TooltipProvider delayDuration={200}>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Badge variant="outline" className="gap-1 shrink-0">
                                <Info className="h-3 w-3" />
                                clip
                              </Badge>
                            </TooltipTrigger>
                            <TooltipContent side="top" className="max-w-xs">
                              <div className="text-xs">
                                <div><span className="font-semibold">Source:</span> {c.source ?? "—"}</div>
                                <div><span className="font-semibold">License:</span> {c.license ?? "—"}</div>
                              </div>
                            </TooltipContent>
                          </Tooltip>
                        </TooltipProvider>
                      )}
                    </div>
                    <span className="text-sm tabular-nums text-muted-foreground shrink-0">
                      {c.plays.toLocaleString()}
                    </span>
                  </li>
                ))}
              </ol>
            </div>

            {/* Per-lesson fingerspelled % */}
            <div>
              <h4 className="text-sm font-semibold mb-3 flex items-center gap-2">
                <Hand className="h-4 w-4 text-muted-foreground" />
                Fingerspelled share per lesson
              </h4>
              <p className="text-xs text-muted-foreground mb-3">
                High % means many words had no whole-word clip and had to be spelled letter by letter — candidates for adding new signs.
              </p>
              <ul className="space-y-3">
                {perLesson.map((l) => {
                  const pct = l.totalPlays > 0 ? (l.fingerspelledPlays / l.totalPlays) * 100 : 0;
                  return (
                    <li key={l.lessonId} className="space-y-1">
                      <div className="flex items-center justify-between gap-2 text-sm">
                        <span className="font-medium truncate">{l.title}</span>
                        <span className="tabular-nums text-muted-foreground shrink-0">
                          {pct.toFixed(0)}% · {l.totalPlays} plays
                        </span>
                      </div>
                      <Progress value={pct} className="h-2" />
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};
