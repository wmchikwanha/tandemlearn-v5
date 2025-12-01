import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { Mail, Send, Clock, CheckCircle, XCircle, RefreshCw, Trash2, UserPlus } from "lucide-react";

interface Invitation {
  id: string;
  invited_email: string;
  status: string;
  created_at: string;
  expires_at: string;
}

interface InviteStudentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onInviteSent?: () => void;
}

export const InviteStudentDialog = ({ open, onOpenChange, onInviteSent }: InviteStudentDialogProps) => {
  const { toast } = useToast();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [invitations, setInvitations] = useState<Invitation[]>([]);
  const [loadingInvitations, setLoadingInvitations] = useState(false);
  const [teacherName, setTeacherName] = useState("");
  const [teacherId, setTeacherId] = useState("");

  useEffect(() => {
    if (open) {
      loadTeacherInfo();
      loadInvitations();
    }
  }, [open]);

  const loadTeacherInfo = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return;

    setTeacherId(session.user.id);

    const { data: profile } = await supabase
      .from("profiles")
      .select("full_name, email")
      .eq("id", session.user.id)
      .single();

    if (profile) {
      setTeacherName(profile.full_name || profile.email);
    }
  };

  const loadInvitations = async () => {
    setLoadingInvitations(true);
    try {
      const { data, error } = await supabase
        .from("student_invitations")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;
      setInvitations(data || []);
    } catch (error: any) {
      console.error("Error loading invitations:", error);
    } finally {
      setLoadingInvitations(false);
    }
  };

  const sendInvitation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;

    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("send-student-invitation", {
        body: {
          email: email.trim().toLowerCase(),
          teacherName,
          teacherId,
        },
      });

      if (error) throw error;
      if (data?.error) throw new Error(data.error);

      toast({
        title: "Invitation sent!",
        description: `An invitation email has been sent to ${email}`,
      });

      setEmail("");
      loadInvitations();
      onInviteSent?.();
    } catch (error: any) {
      toast({
        title: "Failed to send invitation",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const cancelInvitation = async (invitationId: string) => {
    try {
      const { error } = await supabase
        .from("student_invitations")
        .delete()
        .eq("id", invitationId);

      if (error) throw error;

      toast({
        title: "Invitation cancelled",
        description: "The invitation has been removed.",
      });

      loadInvitations();
    } catch (error: any) {
      toast({
        title: "Error cancelling invitation",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const resendInvitation = async (invitedEmail: string) => {
    setLoading(true);
    try {
      // Delete old invitation first
      await supabase
        .from("student_invitations")
        .delete()
        .eq("invited_email", invitedEmail)
        .eq("status", "pending");

      // Send new invitation
      const { data, error } = await supabase.functions.invoke("send-student-invitation", {
        body: {
          email: invitedEmail,
          teacherName,
          teacherId,
        },
      });

      if (error) throw error;
      if (data?.error) throw new Error(data.error);

      toast({
        title: "Invitation resent!",
        description: `A new invitation has been sent to ${invitedEmail}`,
      });

      loadInvitations();
    } catch (error: any) {
      toast({
        title: "Failed to resend invitation",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status: string, expiresAt: string) => {
    const isExpired = new Date(expiresAt) < new Date();
    
    if (status === "accepted") {
      return (
        <Badge variant="default" className="bg-green-500/10 text-green-600 border-green-500/20">
          <CheckCircle className="h-3 w-3 mr-1" />
          Accepted
        </Badge>
      );
    }
    
    if (isExpired || status === "expired") {
      return (
        <Badge variant="secondary" className="bg-muted text-muted-foreground">
          <XCircle className="h-3 w-3 mr-1" />
          Expired
        </Badge>
      );
    }
    
    return (
      <Badge variant="outline" className="bg-amber-500/10 text-amber-600 border-amber-500/20">
        <Clock className="h-3 w-3 mr-1" />
        Pending
      </Badge>
    );
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  const pendingInvitations = invitations.filter(
    (inv) => inv.status === "pending" && new Date(inv.expires_at) > new Date()
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[80vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <UserPlus className="h-5 w-5 text-primary" />
            Invite Students
          </DialogTitle>
          <DialogDescription>
            Send email invitations to students to join your classroom
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={sendInvitation} className="space-y-4 pb-4 border-b">
          <div className="space-y-2">
            <Label htmlFor="student-email">Student Email</Label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  id="student-email"
                  type="email"
                  placeholder="student@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="pl-9"
                  required
                />
              </div>
              <Button type="submit" disabled={loading || !email.trim()}>
                <Send className="h-4 w-4 mr-2" />
                {loading ? "Sending..." : "Send"}
              </Button>
            </div>
          </div>
        </form>

        <div className="flex-1 overflow-y-auto space-y-3 py-4">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-medium text-muted-foreground">
              Pending Invitations ({pendingInvitations.length})
            </h4>
            <Button
              variant="ghost"
              size="sm"
              onClick={loadInvitations}
              disabled={loadingInvitations}
            >
              <RefreshCw className={`h-3 w-3 ${loadingInvitations ? "animate-spin" : ""}`} />
            </Button>
          </div>

          {loadingInvitations ? (
            <div className="text-center py-8 text-muted-foreground">
              Loading invitations...
            </div>
          ) : invitations.length === 0 ? (
            <div className="text-center py-8">
              <Mail className="h-10 w-10 mx-auto text-muted-foreground/50 mb-2" />
              <p className="text-muted-foreground text-sm">
                No invitations sent yet
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {invitations.map((invitation) => {
                const isExpired = new Date(invitation.expires_at) < new Date();
                const canResend = invitation.status === "pending" && isExpired;
                const canCancel = invitation.status === "pending" && !isExpired;

                return (
                  <div
                    key={invitation.id}
                    className="flex items-center justify-between p-3 rounded-lg bg-muted/50 hover:bg-muted transition-colors"
                  >
                    <div className="flex-1 min-w-0">
                      <p className="font-medium truncate">{invitation.invited_email}</p>
                      <p className="text-xs text-muted-foreground">
                        Sent {formatDate(invitation.created_at)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 ml-2">
                      {getStatusBadge(invitation.status, invitation.expires_at)}
                      {canResend && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => resendInvitation(invitation.invited_email)}
                          disabled={loading}
                        >
                          <RefreshCw className="h-3 w-3" />
                        </Button>
                      )}
                      {canCancel && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => cancelInvitation(invitation.id)}
                          className="text-destructive hover:text-destructive"
                        >
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Done
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
