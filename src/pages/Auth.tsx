import { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useToast } from "@/hooks/use-toast";
import { LogIn, UserPlus, Mail } from "lucide-react";
import Footer from "@/components/Footer";
import { AboutDialog } from "@/components/AboutDialog";

interface InvitationData {
  id: string;
  teacher_id: string;
  invited_email: string;
  status: string;
  teacherName?: string;
}

const Auth = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [invitationToken, setInvitationToken] = useState<string | null>(null);
  const [invitationData, setInvitationData] = useState<InvitationData | null>(null);
  const [validatingInvite, setValidatingInvite] = useState(false);

  useEffect(() => {
    // Check for invitation token in URL
    const invite = searchParams.get("invite");
    if (invite) {
      setInvitationToken(invite);
      validateInvitation(invite);
    }

    // Check if user is already logged in
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) {
        navigate("/role-selection");
      }
    });

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_IN' && session) {
        // If we have an invitation, don't navigate yet - let handleSignUp handle it
        if (!invitationToken) {
          navigate("/role-selection");
        }
      }
    });

    return () => subscription.unsubscribe();
  }, [navigate, searchParams]);

  const validateInvitation = async (token: string) => {
    setValidatingInvite(true);
    try {
      // Fetch invitation details
      const { data: invitation, error } = await supabase
        .from("student_invitations")
        .select("*")
        .eq("invitation_token", token)
        .eq("status", "pending")
        .maybeSingle();

      if (error) throw error;

      if (!invitation) {
        toast({
          title: "Invalid invitation",
          description: "This invitation link is invalid or has expired.",
          variant: "destructive",
        });
        setInvitationToken(null);
        return;
      }

      // Check if expired
      if (new Date(invitation.expires_at) < new Date()) {
        toast({
          title: "Invitation expired",
          description: "This invitation has expired. Please ask your teacher for a new one.",
          variant: "destructive",
        });
        setInvitationToken(null);
        return;
      }

      // Get teacher name
      const { data: teacherProfile } = await supabase
        .from("profiles")
        .select("full_name, email")
        .eq("id", invitation.teacher_id)
        .single();

      setInvitationData({
        ...invitation,
        teacherName: teacherProfile?.full_name || teacherProfile?.email || "Your teacher",
      });

      // Pre-fill email from invitation
      setEmail(invitation.invited_email);
    } catch (error: any) {
      console.error("Error validating invitation:", error);
      toast({
        title: "Error",
        description: "Failed to validate invitation. Please try again.",
        variant: "destructive",
      });
    } finally {
      setValidatingInvite(false);
    }
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/role-selection`,
          data: {
            full_name: fullName,
          }
        }
      });

      if (error) throw error;

      if (data.user) {
        // If this is an invited student, process the invitation
        if (invitationData) {
          await processInvitation(data.user.id);
        } else {
          toast({
            title: "Account created!",
            description: "Please select your role to continue.",
          });
          navigate("/role-selection");
        }
      }
    } catch (error: any) {
      toast({
        title: "Sign up failed",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const processInvitation = async (userId: string) => {
    if (!invitationData) return;

    try {
      // 1. Create profile
      const { error: profileError } = await supabase
        .from("profiles")
        .insert({
          id: userId,
          email: email.toLowerCase(),
          full_name: fullName,
        });

      if (profileError && !profileError.message.includes("duplicate")) {
        console.error("Profile creation error:", profileError);
      }

      // 2. Assign student role
      const { error: roleError } = await supabase
        .from("user_roles")
        .insert({
          user_id: userId,
          role: "student",
        });

      if (roleError) {
        console.error("Role assignment error:", roleError);
        throw new Error("Failed to assign student role");
      }

      // 3. Create teacher-student link
      const { error: linkError } = await supabase
        .from("teacher_students")
        .insert({
          teacher_id: invitationData.teacher_id,
          student_id: userId,
          invitation_id: invitationData.id,
        });

      if (linkError) {
        console.error("Teacher-student link error:", linkError);
        // Don't throw - continue even if this fails
      }

      // 4. Update invitation status
      const { error: updateError } = await supabase
        .from("student_invitations")
        .update({ status: "accepted" })
        .eq("id", invitationData.id);

      if (updateError) {
        console.error("Invitation update error:", updateError);
      }

      toast({
        title: "Welcome to TandemLearn!",
        description: `You've been connected with ${invitationData.teacherName}. Let's get started!`,
      });

      // Navigate to student dashboard
      navigate("/student/timetable");
    } catch (error: any) {
      console.error("Error processing invitation:", error);
      toast({
        title: "Account created",
        description: "Your account was created but there was an issue with the invitation. Please contact your teacher.",
        variant: "default",
      });
      navigate("/role-selection");
    }
  };

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) throw error;

      if (data.session) {
        // Check if user has a role
        const { data: roleData } = await supabase
          .from('user_roles')
          .select('role')
          .eq('user_id', data.user.id)
          .single();

        if (roleData) {
          navigate(roleData.role === 'teacher' ? '/teacher' : '/student/timetable');
        } else {
          navigate('/role-selection');
        }
      }
    } catch (error: any) {
      toast({
        title: "Sign in failed",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-muted/30 to-background flex items-center justify-center p-4">
      <AboutDialog />
      <Card className="w-full max-w-md">
        <CardHeader className="space-y-1">
          <CardTitle className="text-3xl font-bold text-center bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">
            TandemLearn
          </CardTitle>
          <CardDescription className="text-center">
            {invitationData 
              ? "Complete your signup to join the classroom"
              : "Sign in or create an account to get started"
            }
          </CardDescription>
        </CardHeader>
        <CardContent>
          {validatingInvite ? (
            <div className="text-center py-8">
              <p className="text-muted-foreground">Validating invitation...</p>
            </div>
          ) : invitationData ? (
            // Invitation signup flow
            <div className="space-y-4">
              <Alert className="bg-primary/10 border-primary/20">
                <Mail className="h-4 w-4" />
                <AlertDescription>
                  <strong>{invitationData.teacherName}</strong> has invited you to join their classroom!
                </AlertDescription>
              </Alert>

              <form onSubmit={handleSignUp} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="invite-name">Full Name</Label>
                  <Input
                    id="invite-name"
                    type="text"
                    placeholder="Your name"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="invite-email">Email</Label>
                  <Input
                    id="invite-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    disabled
                    className="bg-muted"
                  />
                  <p className="text-xs text-muted-foreground">
                    This email was specified in your invitation
                  </p>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="invite-password">Create Password</Label>
                  <Input
                    id="invite-password"
                    type="password"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    minLength={6}
                  />
                </div>
                <Button type="submit" className="w-full" disabled={loading}>
                  <UserPlus className="mr-2 h-4 w-4" />
                  {loading ? "Creating account..." : "Join Classroom"}
                </Button>
              </form>

              <div className="text-center">
                <button
                  type="button"
                  onClick={() => {
                    setInvitationToken(null);
                    setInvitationData(null);
                    setEmail("");
                    navigate("/auth", { replace: true });
                  }}
                  className="text-sm text-muted-foreground hover:text-primary underline"
                >
                  Sign in with a different account
                </button>
              </div>
            </div>
          ) : (
            // Regular auth flow
            <Tabs defaultValue="signin" className="w-full">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="signin">Sign In</TabsTrigger>
                <TabsTrigger value="signup">Sign Up</TabsTrigger>
              </TabsList>
              
              <TabsContent value="signin">
                <form onSubmit={handleSignIn} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="signin-email">Email</Label>
                    <Input
                      id="signin-email"
                      type="email"
                      placeholder="you@example.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="signin-password">Password</Label>
                    <Input
                      id="signin-password"
                      type="password"
                      placeholder="••••••••"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                    />
                  </div>
                  <Button type="submit" className="w-full" disabled={loading}>
                    <LogIn className="mr-2 h-4 w-4" />
                    {loading ? "Signing in..." : "Sign In"}
                  </Button>
                </form>
              </TabsContent>
              
              <TabsContent value="signup">
                <form onSubmit={handleSignUp} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="signup-name">Full Name</Label>
                    <Input
                      id="signup-name"
                      type="text"
                      placeholder="John Doe"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="signup-email">Email</Label>
                    <Input
                      id="signup-email"
                      type="email"
                      placeholder="you@example.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="signup-password">Password</Label>
                    <Input
                      id="signup-password"
                      type="password"
                      placeholder="••••••••"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      minLength={6}
                    />
                  </div>
                  <Button type="submit" className="w-full" disabled={loading}>
                    <UserPlus className="mr-2 h-4 w-4" />
                    {loading ? "Creating account..." : "Sign Up"}
                  </Button>
                </form>
              </TabsContent>
            </Tabs>
          )}
        </CardContent>
      </Card>
      <Footer />
    </div>
  );
};

export default Auth;
