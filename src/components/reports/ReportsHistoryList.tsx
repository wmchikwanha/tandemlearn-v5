import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { FileText, Eye, Download, Loader2 } from "lucide-react";
import { exportStudentReportPDF } from "@/utils/studentReportPDF";
import type { StudentReport } from "./StudentReportView";

interface Props {
  studentId: string;
  onView: (report: StudentReport) => void;
  refreshKey?: number;
}

export const ReportsHistoryList = ({ studentId, onView, refreshKey }: Props) => {
  const [reports, setReports] = useState<StudentReport[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      const { data } = await supabase
        .from("student_reports")
        .select("*")
        .eq("student_id", studentId)
        .order("created_at", { ascending: false });
      if (active) {
        setReports((data as any) || []);
        setLoading(false);
      }
    })();
    return () => { active = false; };
  }, [studentId, refreshKey]);

  if (loading) return <div className="py-6 text-center"><Loader2 className="h-5 w-5 animate-spin mx-auto" /></div>;
  if (reports.length === 0) {
    return <p className="text-sm text-center text-muted-foreground py-6">No reports generated yet.</p>;
  }

  const fmt = (d: string) => new Date(d).toLocaleDateString("en-ZA", { day: "numeric", month: "short", year: "numeric" });

  return (
    <div className="space-y-2">
      {reports.map((r) => (
        <Card key={r.id}>
          <CardContent className="p-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-3 min-w-0 flex-1">
              <FileText className="h-4 w-4 text-primary shrink-0" />
              <div className="min-w-0">
                <p className="text-sm font-medium">
                  {fmt(r.period_start)} – {fmt(r.period_end)}
                </p>
                <p className="text-xs text-muted-foreground">Generated {fmt(r.created_at)}</p>
              </div>
              <Badge
                variant={r.status === "shared" ? "default" : r.status === "finalised" ? "secondary" : "outline"}
                className="capitalize text-xs"
              >
                {r.status}
              </Badge>
            </div>
            <div className="flex gap-1">
              <Button size="icon" variant="ghost" onClick={() => onView(r)} title="View">
                <Eye className="h-4 w-4" />
              </Button>
              <Button size="icon" variant="ghost" onClick={() => exportStudentReportPDF(r)} title="Download PDF">
                <Download className="h-4 w-4" />
              </Button>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
};