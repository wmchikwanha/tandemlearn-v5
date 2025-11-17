import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { ArrowLeft, Download, Wifi, WifiOff, Save, BookOpen } from "lucide-react";

const Student = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [transcript, setTranscript] = useState("");
  const [isConnected, setIsConnected] = useState(true);
  const [isLive, setIsLive] = useState(false);
  const transcriptEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    loadInitialTranscript();
    setupRealtimeSubscription();
  }, []);

  useEffect(() => {
    // Auto-scroll to bottom when transcript updates
    transcriptEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [transcript]);

  const loadInitialTranscript = async () => {
    const { data, error } = await supabase
      .from('live_transcription')
      .select('*')
      .eq('session_name', 'live_class')
      .single();

    if (error) {
      console.error("Error loading transcript:", error);
      setIsConnected(false);
      return;
    }

    if (data) {
      setTranscript(data.transcription_text || "");
      setIsLive(data.is_active || false);
      setIsConnected(true);
    }
  };

  const setupRealtimeSubscription = () => {
    const channel = supabase
      .channel('live_transcription_changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'live_transcription',
          filter: 'session_name=eq.live_class'
        },
        (payload: any) => {
          console.log('Received update:', payload);
          if (payload.new) {
            setTranscript(payload.new.transcription_text || "");
            setIsLive(payload.new.is_active || false);
            setIsConnected(true);
          }
        }
      )
      .subscribe((status) => {
        console.log('Subscription status:', status);
        setIsConnected(status === 'SUBSCRIBED');
      });

    return () => {
      supabase.removeChannel(channel);
    };
  };

  const saveTranscript = () => {
    if (!transcript) {
      toast({
        title: "No Content",
        description: "There's no transcript to save yet",
        variant: "destructive",
      });
      return;
    }

    const blob = new Blob([transcript], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `transcript-${new Date().toISOString().split('T')[0]}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    toast({
      title: "Transcript Saved",
      description: "Downloaded successfully for your revision",
    });
  };

  const saveTranscriptToLibrary = async () => {
    if (!transcript) {
      toast({
        title: "No Content",
        description: "There's no transcript to save yet",
        variant: "destructive",
      });
      return;
    }

    const title = prompt("Enter a title for this transcript:");
    if (!title) return;

    const { error } = await supabase
      .from('saved_transcripts')
      .insert({
        title,
        session_name: 'live_class',
        transcript_text: transcript,
        saved_by: 'student',
        language: 'en'
      });

    if (error) {
      toast({
        title: "Error",
        description: "Failed to save transcript",
        variant: "destructive",
      });
      return;
    }

    toast({
      title: "Saved!",
      description: "Transcript saved to library. Visit My Transcripts to chat with AI about it!",
    });
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-muted/30 to-background p-4 md:p-8">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate("/")}
            className="gap-2"
          >
            <ArrowLeft className="h-4 w-4" />
            Back
          </Button>
          <div className="flex items-center gap-4">
            <div className={`flex items-center gap-2 px-3 py-1.5 rounded-full border ${
              isConnected 
                ? 'bg-secondary/10 border-secondary' 
                : 'bg-destructive/10 border-destructive'
            }`}>
              {isConnected ? (
                <>
                  <Wifi className="h-4 w-4 text-secondary" />
                  <span className="text-sm font-medium text-secondary">Connected</span>
                </>
              ) : (
                <>
                  <WifiOff className="h-4 w-4 text-destructive" />
                  <span className="text-sm font-medium text-destructive">Offline</span>
                </>
              )}
            </div>
            {isLive && (
              <div className="flex items-center gap-2 px-3 py-1.5 bg-live/10 border border-live rounded-full animate-pulse">
                <div className="h-2 w-2 bg-live rounded-full" />
                <span className="text-sm font-medium text-live">Live</span>
              </div>
            )}
          </div>
        </div>

        <Card className="p-8 space-y-6 shadow-lg border-2">
          <div className="space-y-2">
            <h1 className="text-3xl font-bold text-foreground">Student Mode</h1>
            <p className="text-muted-foreground">
              Receiving live transcription from your teacher
            </p>
          </div>

          {/* Live Transcription Display */}
          <div className="space-y-4">
            <div className="min-h-[500px] max-h-[600px] p-6 bg-card border-2 rounded-lg shadow-inner overflow-y-auto">
              <p className="text-lg leading-relaxed whitespace-pre-wrap">
                {transcript || (
                  <span className="text-muted-foreground italic">
                    Waiting for teacher to start broadcasting...
                  </span>
                )}
              </p>
              <div ref={transcriptEndRef} />
            </div>

            {/* Footer Controls */}
            <div className="flex items-center justify-between pt-4 border-t">
              <div className="text-sm text-muted-foreground">
                {isConnected ? (
                  isLive ? (
                    "Status: Live (Receiving)"
                  ) : (
                    "Status: Connected (Not Broadcasting)"
                  )
                ) : (
                  "Status: Offline (Saving Locally)"
                )}
              </div>
              <div className="flex gap-2">
                <Button
                  onClick={saveTranscriptToLibrary}
                  variant="default"
                  className="gap-2"
                  disabled={!transcript}
                >
                  <Save className="h-4 w-4" />
                  Save to Library
                </Button>
                <Button
                  onClick={saveTranscript}
                  variant="outline"
                  className="gap-2"
                  disabled={!transcript}
                >
                  <Download className="h-4 w-4" />
                  Export TXT
                </Button>
                <Button
                  onClick={() => navigate("/transcripts")}
                  variant="outline"
                  className="gap-2"
                >
                  <BookOpen className="h-4 w-4" />
                  My Transcripts
                </Button>
              </div>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
};

export default Student;
