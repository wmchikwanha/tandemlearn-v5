import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Accessibility, BookOpen, Globe2, UserCircle, Users, WifiOff } from "lucide-react";
import Footer from "@/components/Footer";
import { AboutDialog } from "@/components/AboutDialog";
import { supabase } from "@/integrations/supabase/client";
import logoText from "@/assets/logo-text.png";

const Index = () => {
  const navigate = useNavigate();
  const [checkingAuth, setCheckingAuth] = useState(true);

  useEffect(() => {
    const checkExistingSession = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      
      if (session) {
        const { data: roleData } = await supabase
          .from('user_roles')
          .select('role')
          .eq('user_id', session.user.id)
          .maybeSingle();

        if (roleData) {
          if (roleData.role === 'admin') {
            navigate('/admin');
          } else if (roleData.role === 'teacher') {
            navigate('/teacher');
          } else {
            navigate('/student/timetable');
          }
          return;
        } else {
          navigate('/role-selection');
          return;
        }
      }
      
      setCheckingAuth(false);
    };

    checkExistingSession();
  }, [navigate]);

  if (checkingAuth) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-background via-muted/30 to-background flex items-center justify-center">
        <p className="text-muted-foreground">Loading...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-muted/30 to-background flex items-center justify-center p-4">
      <AboutDialog />
      <div className="max-w-4xl w-full space-y-8">
        {/* Hero Section */}
        <div className="text-center space-y-4 animate-in fade-in slide-in-from-top-4 duration-1000">
          <img 
            src={logoText} 
            alt="TandemLearn™" 
            className="h-20 md:h-28 mx-auto object-contain"
          />
          <p className="text-xl md:text-2xl font-semibold text-primary animate-in fade-in slide-in-from-top-6 duration-1000 delay-200">
            The Classroom That Adapts to You
          </p>
          <p className="text-base text-muted-foreground max-w-2xl mx-auto leading-relaxed animate-in fade-in duration-1000 delay-300">
            TandemLearn is an assistive classroom prototype that helps teachers and learners stay connected
            through live speech-to-text, shared lesson communication and sign-language support. Teachers
            broadcast from the lesson, while students receive the transcript and supporting visual cues in
            real time.
          </p>
          <p className="text-sm text-muted-foreground/80 max-w-xl mx-auto leading-relaxed animate-in fade-in duration-1000 delay-400">
            Designed for deaf and hard-of-hearing learners, neurodivergent learners and multilingual
            classrooms where clearer access to the teacher’s words can improve participation.
          </p>
        </div>

        {/* Mode Selection Cards */}
        <div className="grid md:grid-cols-2 gap-6 animate-in fade-in slide-in-from-bottom-4 duration-1000 delay-500">
          {/* Teacher Card */}
          <Card 
            className="group p-8 space-y-6 cursor-pointer transition-all duration-300 hover:shadow-xl hover:scale-[1.02] hover:border-primary border-2"
            onClick={() => navigate("/auth")}
          >
            <div className="space-y-4">
              <div className="h-16 w-16 rounded-2xl bg-primary/10 flex items-center justify-center group-hover:bg-primary/20 transition-colors">
                <UserCircle className="h-10 w-10 text-primary" />
              </div>
              <div className="space-y-2">
                <h2 className="text-2xl font-bold text-foreground">
                  Teacher Mode
                </h2>
                <p className="text-muted-foreground">
                  Start broadcasting live transcription to your classroom
                </p>
              </div>
            </div>
            <Button 
              className="w-full text-lg py-6 group-hover:bg-primary group-hover:text-primary-foreground transition-all"
              size="lg"
            >
              Start Class
            </Button>
          </Card>

          {/* Student Card */}
          <Card 
            className="group p-8 space-y-6 cursor-pointer transition-all duration-300 hover:shadow-xl hover:scale-[1.02] hover:border-secondary border-2"
            onClick={() => navigate("/auth")}
          >
            <div className="space-y-4">
              <div className="h-16 w-16 rounded-2xl bg-secondary/10 flex items-center justify-center group-hover:bg-secondary/20 transition-colors">
                <Users className="h-10 w-10 text-secondary" />
              </div>
              <div className="space-y-2">
                <h2 className="text-2xl font-bold text-foreground">
                  Student Mode
                </h2>
                <p className="text-muted-foreground">
                  Join the class and receive live transcription in real-time
                </p>
              </div>
            </div>
            <Button 
              className="w-full text-lg py-6 bg-secondary hover:bg-secondary/90 text-secondary-foreground group-hover:shadow-lg transition-all"
              size="lg"
            >
              Join Class
            </Button>
          </Card>
        </div>

        {/* Capability overview */}
        <div className="grid md:grid-cols-2 gap-4 pt-8 animate-in fade-in duration-1000 delay-700">
          <Card className="p-6 space-y-3 border-2">
            <div className="h-11 w-11 rounded-xl bg-primary/10 flex items-center justify-center">
              <BookOpen className="h-6 w-6 text-primary" />
            </div>
            <h2 className="text-xl font-bold text-foreground">Live lesson access</h2>
            <p className="text-sm leading-relaxed text-muted-foreground">
              A teacher can broadcast a lesson while students follow the speech-to-text transcript on their
              own device. The aim is to reduce the access gap between spoken classroom discussion and the
              learner’s preferred way of receiving information.
            </p>
          </Card>
          <Card className="p-6 space-y-3 border-2">
            <div className="h-11 w-11 rounded-xl bg-secondary/10 flex items-center justify-center">
              <Accessibility className="h-6 w-6 text-secondary" />
            </div>
            <h2 className="text-xl font-bold text-foreground">Visual and sign support</h2>
            <p className="text-sm leading-relaxed text-muted-foreground">
              Sign-language panels, visual prompts and fingerspelling support provide additional routes into
              the lesson. These features are intended to complement, not replace, a qualified interpreter,
              teacher judgement or an individual learner support plan.
            </p>
          </Card>
          <Card className="p-6 space-y-3 border-2">
            <div className="h-11 w-11 rounded-xl bg-accent/10 flex items-center justify-center">
              <Globe2 className="h-6 w-6 text-accent" />
            </div>
            <h2 className="text-xl font-bold text-foreground">Inclusive communication</h2>
            <p className="text-sm leading-relaxed text-muted-foreground">
              Multi-language-ready classroom tools help teachers share clearer instructions and give learners
              more than one way to engage. The experience can be adapted to the language, access needs and
              classroom routines of each school.
            </p>
          </Card>
          <Card className="p-6 space-y-3 border-2">
            <div className="h-11 w-11 rounded-xl bg-primary/10 flex items-center justify-center">
              <WifiOff className="h-6 w-6 text-primary" />
            </div>
            <h2 className="text-xl font-bold text-foreground">Designed for real classrooms</h2>
            <p className="text-sm leading-relaxed text-muted-foreground">
              Real-time synchronisation, offline-capable flows and simple teacher and student modes are
              designed for practical use where connectivity and device access may vary. It remains a working
              prototype and should be tested with learners and educators in the intended setting.
            </p>
          </Card>
        </div>
        <div className="pt-8 text-center">
          <p className="text-xs leading-relaxed text-muted-foreground max-w-2xl mx-auto">
            TandemLearn is an assistive education tool, not a substitute for a teacher, interpreter, speech
            and language professional, or agreed school accommodations. Recognition quality can vary with
            accent, noise, language and connectivity, so classroom users should review important information.
          </p>
        </div>
      </div>
      <Footer />
    </div>
  );
};

export default Index;
