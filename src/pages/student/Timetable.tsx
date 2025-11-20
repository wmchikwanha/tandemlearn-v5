import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { ArrowLeft, Calendar } from "lucide-react";
import { UpcomingLessonCard } from "@/components/timetable/UpcomingLessonCard";
import { WeeklyTimetable } from "@/components/timetable/WeeklyTimetable";
import { TodaySchedule } from "@/components/timetable/TodaySchedule";
import Footer from "@/components/Footer";

interface Lesson {
  id: string;
  title: string;
  description: string | null;
  day_of_week: number;
  start_time: string;
  end_time: string;
  session_name: string;
  language: string;
  is_recurring: boolean;
  is_active: boolean;
  teacher_id: string;
}

const Timetable = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    checkAuthAndLoadLessons();
  }, []);

  const checkAuthAndLoadLessons = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    
    if (!session) {
      navigate("/auth");
      return;
    }

    // Check if user is a student
    const { data: roleData } = await supabase
      .from('user_roles')
      .select('role')
      .eq('user_id', session.user.id)
      .eq('role', 'student')
      .single();

    if (!roleData) {
      toast({
        title: "Access denied",
        description: "Only students can access this page.",
        variant: "destructive",
      });
      navigate("/");
      return;
    }

    loadAssignedLessons(session.user.id);
  };

  const loadAssignedLessons = async (studentId: string) => {
    try {
      // Get lessons the student is assigned to
      const { data: assignments, error: assignmentsError } = await supabase
        .from('lesson_assignments')
        .select('lesson_id')
        .eq('student_id', studentId);

      if (assignmentsError) throw assignmentsError;

      if (!assignments || assignments.length === 0) {
        setLessons([]);
        setLoading(false);
        return;
      }

      const lessonIds = assignments.map(a => a.lesson_id);

      // Get lesson details
      const { data: lessonsData, error: lessonsError } = await supabase
        .from('lessons')
        .select('*')
        .in('id', lessonIds)
        .eq('is_active', true)
        .order('day_of_week', { ascending: true })
        .order('start_time', { ascending: true });

      if (lessonsError) throw lessonsError;

      setLessons(lessonsData || []);
    } catch (error: any) {
      toast({
        title: "Error loading lessons",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-background via-muted/30 to-background flex items-center justify-center">
        <p className="text-muted-foreground">Loading your timetable...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-muted/30 to-background">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="flex items-center gap-4 mb-8">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate("/student")}
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-4xl font-bold bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">
              My Timetable
            </h1>
            <p className="text-muted-foreground mt-1">
              Your scheduled lessons and class schedule
            </p>
          </div>
        </div>

        {lessons.length === 0 ? (
          <div className="text-center py-16">
            <div className="inline-flex h-20 w-20 rounded-full bg-secondary/10 items-center justify-center mb-4">
              <Calendar className="h-10 w-10 text-secondary" />
            </div>
            <h3 className="text-xl font-semibold mb-2">No lessons assigned yet</h3>
            <p className="text-muted-foreground mb-6">
              Contact your teacher to be enrolled in lessons
            </p>
          </div>
        ) : (
          <div className="grid lg:grid-cols-3 gap-6">
            {/* Main Content - 2 columns */}
            <div className="lg:col-span-2 space-y-6">
              {/* Upcoming Lesson */}
              <UpcomingLessonCard lessons={lessons} />

              {/* Weekly Timetable */}
              <div className="space-y-4">
                <h2 className="text-2xl font-semibold">Weekly Schedule</h2>
                <WeeklyTimetable lessons={lessons} />
              </div>
            </div>

            {/* Sidebar - 1 column */}
            <div className="space-y-6">
              <TodaySchedule lessons={lessons} />
            </div>
          </div>
        )}
      </div>
      <Footer />
    </div>
  );
};

export default Timetable;
