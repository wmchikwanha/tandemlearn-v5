import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Edit, Trash2, Users, Clock, FileText } from "lucide-react";
import { useState } from "react";
import { StudentAssignmentDialog } from "./StudentAssignmentDialog";
import { LessonMaterialsList } from "./LessonMaterialsList";
import { LessonMaterialsUpload } from "./LessonMaterialsUpload";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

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
}

interface LessonCardProps {
  lesson: Lesson;
  onEdit: (lesson: Lesson) => void;
  onDelete: (lessonId: string) => void;
}

const dayColors: Record<number, string> = {
  0: "bg-pink-500/10 text-pink-700 border-pink-500/20",
  1: "bg-blue-500/10 text-blue-700 border-blue-500/20",
  2: "bg-green-500/10 text-green-700 border-green-500/20",
  3: "bg-purple-500/10 text-purple-700 border-purple-500/20",
  4: "bg-orange-500/10 text-orange-700 border-orange-500/20",
  5: "bg-red-500/10 text-red-700 border-red-500/20",
  6: "bg-teal-500/10 text-teal-700 border-teal-500/20",
};

const dayNames = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export const LessonCard = ({ lesson, onEdit, onDelete }: LessonCardProps) => {
  const [isAssignmentDialogOpen, setIsAssignmentDialogOpen] = useState(false);
  const [isMaterialsDialogOpen, setIsMaterialsDialogOpen] = useState(false);
  const [refreshMaterials, setRefreshMaterials] = useState(0);

  const formatTime = (time: string) => {
    return new Date(`2000-01-01T${time}`).toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    });
  };

  return (
    <>
      <Card className="group hover:shadow-lg transition-all duration-300 border-2">
        <CardHeader>
          <div className="flex items-start justify-between">
            <Badge className={`${dayColors[lesson.day_of_week]} border mb-2`}>
              {dayNames[lesson.day_of_week]}
            </Badge>
            {!lesson.is_active && (
              <Badge variant="secondary">Inactive</Badge>
            )}
          </div>
          <CardTitle className="text-xl">{lesson.title}</CardTitle>
          <CardDescription className="line-clamp-2">
            {lesson.description || "No description"}
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-2">
          <div className="flex items-center text-sm text-muted-foreground">
            <Clock className="mr-2 h-4 w-4" />
            {formatTime(lesson.start_time)} - {formatTime(lesson.end_time)}
          </div>
          <div className="text-sm text-muted-foreground">
            Session: <span className="font-medium">{lesson.session_name}</span>
          </div>
          {lesson.is_recurring && (
            <Badge variant="outline" className="text-xs">
              Recurring Weekly
            </Badge>
          )}
        </CardContent>

        <CardFooter className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            className="flex-1"
            onClick={() => setIsAssignmentDialogOpen(true)}
          >
            <Users className="mr-2 h-4 w-4" />
            Students
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="flex-1"
            onClick={() => setIsMaterialsDialogOpen(true)}
          >
            <FileText className="mr-2 h-4 w-4" />
            Materials
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => onEdit(lesson)}
          >
            <Edit className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => {
              if (confirm("Are you sure you want to delete this lesson?")) {
                onDelete(lesson.id);
              }
            }}
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </CardFooter>
      </Card>

      <StudentAssignmentDialog
        open={isAssignmentDialogOpen}
        onOpenChange={setIsAssignmentDialogOpen}
        lessonId={lesson.id}
        lessonTitle={lesson.title}
      />

      <Dialog open={isMaterialsDialogOpen} onOpenChange={setIsMaterialsDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Lesson Materials - {lesson.title}</DialogTitle>
          </DialogHeader>
          <div className="space-y-6">
            <LessonMaterialsUpload
              lessonId={lesson.id}
              onUploadComplete={() => setRefreshMaterials(prev => prev + 1)}
            />
            <LessonMaterialsList
              lessonId={lesson.id}
              canDelete={true}
              refreshTrigger={refreshMaterials}
            />
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
};
