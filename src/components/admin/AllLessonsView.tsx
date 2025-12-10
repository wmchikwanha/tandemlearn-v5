import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { BookOpen, Clock, Users, User, FileText } from "lucide-react";
import { LessonMaterialsList } from "@/components/lessons/LessonMaterialsList";
import { LessonMaterialsUpload } from "@/components/lessons/LessonMaterialsUpload";

interface LessonWithTeacher {
  id: string;
  title: string;
  description: string | null;
  day_of_week: number;
  start_time: string;
  end_time: string;
  session_name: string;
  teacher_id: string;
  teacher_name: string | null;
  teacher_email: string;
  student_count: number;
}

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

interface AllLessonsViewProps {
  refreshKey?: number;
}

export function AllLessonsView({ refreshKey }: AllLessonsViewProps) {
  const [lessons, setLessons] = useState<LessonWithTeacher[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedLesson, setSelectedLesson] = useState<LessonWithTeacher | null>(null);
  const [isMaterialsDialogOpen, setIsMaterialsDialogOpen] = useState(false);
  const [refreshMaterials, setRefreshMaterials] = useState(0);

  useEffect(() => {
    loadLessons();
  }, [refreshKey]);

  const loadLessons = async () => {
    try {
      // Get all lessons
      const { data: lessonsData } = await supabase
        .from('lessons')
        .select('*')
        .order('day_of_week')
        .order('start_time');

      if (!lessonsData?.length) {
        setLessons([]);
        return;
      }

      // Get all teacher IDs from lessons
      const teacherIds = [...new Set(lessonsData.map(l => l.teacher_id))];

      // Get teacher profiles
      const { data: profiles } = await supabase
        .from('profiles')
        .select('id, email, full_name')
        .in('id', teacherIds);

      // Get student counts
      const { data: assignments } = await supabase
        .from('lesson_assignments')
        .select('lesson_id');

      const lessonsWithTeachers: LessonWithTeacher[] = lessonsData.map(lesson => {
        const teacher = profiles?.find(p => p.id === lesson.teacher_id);
        return {
          id: lesson.id,
          title: lesson.title,
          description: lesson.description,
          day_of_week: lesson.day_of_week,
          start_time: lesson.start_time,
          end_time: lesson.end_time,
          session_name: lesson.session_name,
          teacher_id: lesson.teacher_id,
          teacher_name: teacher?.full_name || null,
          teacher_email: teacher?.email || 'Unknown',
          student_count: assignments?.filter(a => a.lesson_id === lesson.id).length || 0
        };
      });

      setLessons(lessonsWithTeachers);
    } catch (error) {
      console.error('Error loading lessons:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const formatTime = (time: string) => {
    const [hours, minutes] = time.split(':');
    const hour = parseInt(hours);
    const ampm = hour >= 12 ? 'PM' : 'AM';
    const hour12 = hour % 12 || 12;
    return `${hour12}:${minutes} ${ampm}`;
  };

  const openMaterialsDialog = (lesson: LessonWithTeacher) => {
    setSelectedLesson(lesson);
    setIsMaterialsDialogOpen(true);
  };

  if (isLoading) {
    return (
      <Card>
        <CardContent className="py-8 text-center">
          <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary mx-auto"></div>
        </CardContent>
      </Card>
    );
  }

  if (lessons.length === 0) {
    return (
      <Card>
        <CardContent className="py-8 text-center text-muted-foreground">
          No lessons created yet.
        </CardContent>
      </Card>
    );
  }

  // Group lessons by day
  const lessonsByDay = DAYS.map((day, index) => ({
    day,
    lessons: lessons.filter(l => l.day_of_week === index)
  })).filter(d => d.lessons.length > 0);

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BookOpen className="h-5 w-5" />
            All Lessons
          </CardTitle>
          <CardDescription>{lessons.length} lessons across the school</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-6">
            {lessonsByDay.map(({ day, lessons: dayLessons }) => (
              <div key={day}>
                <h3 className="font-semibold text-sm text-muted-foreground mb-3">{day}</h3>
                <div className="space-y-2">
                  {dayLessons.map((lesson) => (
                    <div
                      key={lesson.id}
                      className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50 transition-colors"
                    >
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <p className="font-medium">{lesson.title}</p>
                          <Badge variant="outline" className="text-xs flex items-center gap-1">
                            <User className="h-3 w-3" />
                            {lesson.teacher_name || lesson.teacher_email}
                          </Badge>
                        </div>
                        {lesson.description && (
                          <p className="text-sm text-muted-foreground mt-1">{lesson.description}</p>
                        )}
                      </div>
                      <div className="flex items-center gap-4">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => openMaterialsDialog(lesson)}
                        >
                          <FileText className="mr-2 h-4 w-4" />
                          Materials
                        </Button>
                        <div className="flex items-center gap-1 text-sm text-muted-foreground">
                          <Clock className="h-4 w-4" />
                          {formatTime(lesson.start_time)} - {formatTime(lesson.end_time)}
                        </div>
                        <Badge variant="secondary" className="flex items-center gap-1">
                          <Users className="h-3 w-3" />
                          {lesson.student_count}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Dialog open={isMaterialsDialogOpen} onOpenChange={setIsMaterialsDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              Lesson Materials - {selectedLesson?.title}
              <span className="text-sm font-normal text-muted-foreground ml-2">
                ({selectedLesson?.teacher_name || selectedLesson?.teacher_email})
              </span>
            </DialogTitle>
          </DialogHeader>
          {selectedLesson && (
            <div className="space-y-6">
              <LessonMaterialsUpload
                lessonId={selectedLesson.id}
                onUploadComplete={() => setRefreshMaterials(prev => prev + 1)}
              />
              <LessonMaterialsList
                lessonId={selectedLesson.id}
                canDelete={true}
                refreshTrigger={refreshMaterials}
              />
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
