
CREATE TABLE public.student_reports (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  student_id UUID NOT NULL,
  generated_by UUID NOT NULL,
  period_start DATE NOT NULL,
  period_end DATE NOT NULL,
  report_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  teacher_narrative TEXT,
  teacher_recommendations TEXT,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','finalised','shared')),
  shared_with_guardian_at TIMESTAMP WITH TIME ZONE,
  shared_via_whatsapp_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

CREATE INDEX idx_student_reports_student ON public.student_reports(student_id);
CREATE INDEX idx_student_reports_status ON public.student_reports(status);

ALTER TABLE public.student_reports ENABLE ROW LEVEL SECURITY;

-- Admins: full access
CREATE POLICY "Admins manage all reports"
ON public.student_reports
FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- Teachers: manage reports they generated
CREATE POLICY "Teachers manage own reports"
ON public.student_reports
FOR ALL
TO authenticated
USING (auth.uid() = generated_by AND public.has_role(auth.uid(), 'teacher'))
WITH CHECK (auth.uid() = generated_by AND public.has_role(auth.uid(), 'teacher'));

-- Teachers: view reports for any student assigned to their lessons
CREATE POLICY "Teachers view linked student reports"
ON public.student_reports
FOR SELECT
TO authenticated
USING (
  public.has_role(auth.uid(), 'teacher')
  AND EXISTS (
    SELECT 1 FROM public.lesson_assignments la
    JOIN public.lessons l ON l.id = la.lesson_id
    WHERE la.student_id = student_reports.student_id
      AND l.teacher_id = auth.uid()
  )
);

-- Students: view own non-draft reports
CREATE POLICY "Students view own non-draft reports"
ON public.student_reports
FOR SELECT
TO authenticated
USING (auth.uid() = student_id AND status <> 'draft');

-- Service role: full access (for guardian-lookup edge function)
CREATE POLICY "Service role full access on student_reports"
ON public.student_reports
FOR ALL
TO public
USING (auth.role() = 'service_role')
WITH CHECK (auth.role() = 'service_role');

CREATE TRIGGER update_student_reports_updated_at
BEFORE UPDATE ON public.student_reports
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();
