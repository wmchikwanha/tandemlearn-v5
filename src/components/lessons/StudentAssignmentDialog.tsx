import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Search, UserCheck, UserX } from "lucide-react";

interface Student {
  id: string;
  email: string;
  full_name: string | null;
}

interface StudentAssignmentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  lessonId: string;
  lessonTitle: string;
}

export const StudentAssignmentDialog = ({ open, onOpenChange, lessonId, lessonTitle }: StudentAssignmentDialogProps) => {
  const { toast } = useToast();
  const [students, setStudents] = useState<Student[]>([]);
  const [assignedStudentIds, setAssignedStudentIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [pendingOperations, setPendingOperations] = useState<Set<string>>(new Set());
  const [operationInProgress, setOperationInProgress] = useState(false);

  useEffect(() => {
    if (open) {
      loadStudentsAndAssignments();
    }
  }, [open, lessonId]);

  const loadStudentsAndAssignments = async () => {
    setLoading(true);
    try {
      // Get all students
      const { data: studentRoles, error: rolesError } = await supabase
        .from('user_roles')
        .select('user_id')
        .eq('role', 'student');

      if (rolesError) throw rolesError;

      const studentIds = studentRoles.map(r => r.user_id);

      // Get student profiles
      const { data: profiles, error: profilesError } = await supabase
        .from('profiles')
        .select('id, email, full_name')
        .in('id', studentIds);

      if (profilesError) throw profilesError;

      setStudents(profiles || []);

      // Get current assignments
      const { data: assignments, error: assignmentsError } = await supabase
        .from('lesson_assignments')
        .select('student_id')
        .eq('lesson_id', lessonId);

      if (assignmentsError) throw assignmentsError;

      setAssignedStudentIds(new Set(assignments.map(a => a.student_id)));
    } catch (error: any) {
      toast({
        title: "Error loading students",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const toggleStudent = async (studentId: string, isAssigned: boolean) => {
    // Mark operation as pending
    setPendingOperations(prev => new Set([...prev, studentId]));
    setOperationInProgress(true);

    // Optimistic UI update
    const previousState = new Set(assignedStudentIds);
    if (isAssigned) {
      setAssignedStudentIds(new Set([...assignedStudentIds, studentId]));
    } else {
      const newSet = new Set(assignedStudentIds);
      newSet.delete(studentId);
      setAssignedStudentIds(newSet);
    }

    try {
      if (isAssigned) {
        // Assign student
        const { error } = await supabase
          .from('lesson_assignments')
          .insert({
            lesson_id: lessonId,
            student_id: studentId,
          });

        if (error) throw error;

        toast({
          title: "Student assigned",
          description: "Student has been added to this lesson.",
        });
      } else {
        // Unassign student
        const { error } = await supabase
          .from('lesson_assignments')
          .delete()
          .eq('lesson_id', lessonId)
          .eq('student_id', studentId);

        if (error) throw error;

        toast({
          title: "Student removed",
          description: "Student has been removed from this lesson.",
        });
      }
    } catch (error: any) {
      // Revert optimistic update on error
      setAssignedStudentIds(previousState);
      
      toast({
        title: "Error updating assignment",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      // Clear pending state
      setPendingOperations(prev => {
        const newSet = new Set(prev);
        newSet.delete(studentId);
        return newSet;
      });
      setOperationInProgress(false);
    }
  };

  const filteredStudents = students.filter(student => {
    const query = searchQuery.trim().toLowerCase();
    const studentName = (student.full_name || '').trim().toLowerCase();
    const studentEmail = student.email.trim().toLowerCase();
    return (
      studentEmail.includes(query) ||
      studentName.includes(query)
    );
  });

  const handleDialogClose = (isOpen: boolean) => {
    if (!isOpen && operationInProgress) {
      toast({
        title: "Operation in progress",
        description: "Please wait for the current operation to complete.",
        variant: "destructive",
      });
      return;
    }
    onOpenChange(isOpen);
  };

  return (
    <Dialog open={open} onOpenChange={handleDialogClose}>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle>Assign Students</DialogTitle>
          <DialogDescription>
            Manage student enrollment for <span className="font-semibold">{lessonTitle}</span>
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 flex-1 overflow-hidden flex flex-col">
          <div className="flex items-center gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by name or email..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9"
              />
            </div>
            <Badge variant="secondary">
              {assignedStudentIds.size} enrolled
            </Badge>
          </div>

          <div className="flex-1 overflow-y-auto border rounded-md">
            {loading ? (
              <div className="p-8 text-center text-muted-foreground">
                Loading students...
              </div>
            ) : filteredStudents.length === 0 ? (
              <div className="p-8 text-center">
                <p className="text-muted-foreground">
                  {searchQuery ? "No students found matching your search" : "No students available"}
                </p>
              </div>
            ) : (
              <div className="divide-y">
                {filteredStudents.map((student) => {
                  const isAssigned = assignedStudentIds.has(student.id);
                  const isPending = pendingOperations.has(student.id);
                  return (
                    <div
                      key={student.id}
                      className="flex items-center gap-3 p-4 hover:bg-muted/50 transition-colors"
                    >
                      <Checkbox
                        checked={isAssigned}
                        onCheckedChange={(checked) => toggleStudent(student.id, checked as boolean)}
                        disabled={isPending}
                      />
                      <div className="flex-1 min-w-0">
                        <p className="font-medium truncate">
                          {student.full_name || "Unnamed Student"}
                        </p>
                        <p className="text-sm text-muted-foreground truncate">
                          {student.email}
                        </p>
                      </div>
                      {isPending ? (
                        <div className="h-5 w-5 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                      ) : isAssigned ? (
                        <UserCheck className="h-5 w-5 text-green-500" />
                      ) : (
                        <UserX className="h-5 w-5 text-muted-foreground" />
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        <DialogFooter>
          <Button 
            onClick={() => handleDialogClose(false)} 
            disabled={operationInProgress}
          >
            {operationInProgress ? "Saving..." : "Done"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
