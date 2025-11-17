import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Mic, MicOff, ArrowLeft, Save, BookOpen } from "lucide-react";

const Teacher = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [isRecording, setIsRecording] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [sessionId, setSessionId] = useState<string | null>(null);
  const recognitionRef = useRef<any>(null);
  const transcriptRef = useRef<string>("");

  useEffect(() => {
    initializeSession();
    
    // Check if browser supports speech recognition
    if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
      toast({
        title: "Not Supported",
        description: "Speech recognition is not supported in this browser. Please use Chrome or Edge.",
        variant: "destructive",
      });
    }
  }, []);

  const initializeSession = async () => {
    // Get or create the live session
    const { data, error } = await supabase
      .from('live_transcription')
      .select('*')
      .eq('session_name', 'live_class')
      .single();

    if (error) {
      console.error("Error fetching session:", error);
      return;
    }

    if (data) {
      setSessionId(data.id);
      const text = data.transcription_text || "";
      setTranscript(text);
      transcriptRef.current = text;
    }
  };

  const startRecording = async () => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    const recognition = new SpeechRecognition();
    
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = 'en-US';

    recognition.onstart = () => {
      setIsRecording(true);
      updateSessionStatus(true);
      toast({
        title: "Broadcasting Started",
        description: "Students can now see your live transcription",
      });
    };

    recognition.onresult = async (event: any) => {
      let interimTranscript = '';
      let finalTranscript = '';

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcriptPiece = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          finalTranscript += transcriptPiece + ' ';
        } else {
          interimTranscript += transcriptPiece;
        }
      }

      if (finalTranscript) {
        const newTranscript = transcriptRef.current + finalTranscript;
        transcriptRef.current = newTranscript;
        setTranscript(newTranscript);
        await updateTranscript(newTranscript);
      }
    };

    recognition.onerror = (event: any) => {
      console.error('Speech recognition error:', event.error);
      toast({
        title: "Recognition Error",
        description: "There was an issue with speech recognition. Please try again.",
        variant: "destructive",
      });
      setIsRecording(false);
    };

    recognition.onend = () => {
      if (isRecording) {
        recognition.start();
      }
    };

    recognitionRef.current = recognition;
    recognition.start();
  };

  const stopRecording = () => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
      setIsRecording(false);
      updateSessionStatus(false);
      toast({
        title: "Broadcasting Stopped",
        description: "Live transcription has been paused",
      });
    }
  };

  const updateTranscript = async (text: string) => {
    if (!sessionId) return;

    const { error } = await supabase
      .from('live_transcription')
      .update({ 
        transcription_text: text,
        updated_at: new Date().toISOString()
      })
      .eq('id', sessionId);

    if (error) {
      console.error("Error updating transcript:", error);
    }
  };

  const updateSessionStatus = async (active: boolean) => {
    if (!sessionId) return;

    const { error } = await supabase
      .from('live_transcription')
      .update({ is_active: active })
      .eq('id', sessionId);

    if (error) {
      console.error("Error updating session status:", error);
    }
  };

  const clearTranscript = async () => {
    setTranscript("");
    transcriptRef.current = "";
    await updateTranscript("");
    toast({
      title: "Transcript Cleared",
      description: "Ready for a new session",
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
        saved_by: 'teacher',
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
      description: "Transcript saved to library",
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
          <div className="flex items-center gap-2">
            {isRecording && (
              <div className="flex items-center gap-2 px-3 py-1.5 bg-live/10 border border-live rounded-full animate-pulse">
                <div className="h-2 w-2 bg-live rounded-full" />
                <span className="text-sm font-medium text-live">Live</span>
              </div>
            )}
          </div>
        </div>

        <Card className="p-8 space-y-6 shadow-lg border-2">
          <div className="space-y-2">
            <h1 className="text-3xl font-bold text-foreground">Teacher Mode</h1>
            <p className="text-muted-foreground">
              Start speaking to broadcast live transcription to your students
            </p>
          </div>

          {/* Controls */}
          <div className="flex flex-wrap gap-4">
            <Button
              onClick={isRecording ? stopRecording : startRecording}
              size="lg"
              variant={isRecording ? "destructive" : "default"}
              className="gap-2 text-lg px-8"
            >
              {isRecording ? (
                <>
                  <MicOff className="h-5 w-5" />
                  Stop Broadcasting
                </>
              ) : (
                <>
                  <Mic className="h-5 w-5" />
                  Start Broadcasting
                </>
              )}
            </Button>

            <div className="flex items-center gap-2 px-4 py-2 bg-muted rounded-lg">
              <div className="flex items-center gap-2">
                <div className="h-3 w-3 bg-primary rounded-full" />
                <span className="text-sm font-medium">English</span>
              </div>
              <div className="flex items-center gap-2 opacity-40">
                <div className="h-3 w-3 bg-muted-foreground rounded-full" />
                <span className="text-sm">Shona</span>
              </div>
              <div className="flex items-center gap-2 opacity-40">
                <div className="h-3 w-3 bg-muted-foreground rounded-full" />
                <span className="text-sm">Ndebele</span>
              </div>
            </div>

            <Button
              onClick={saveTranscriptToLibrary}
              variant="outline"
              disabled={!transcript}
              className="gap-2"
            >
              <Save className="h-4 w-4" />
              Save to Library
            </Button>

            <Button
              onClick={clearTranscript}
              variant="outline"
              disabled={!transcript}
            >
              Clear Transcript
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

          {/* Live Transcription Display */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-sm font-medium text-foreground">
                Your Live Transcription
              </label>
              {isRecording && (
                <span className="text-sm text-muted-foreground">
                  Broadcasting to students...
                </span>
              )}
            </div>
            <div className="min-h-[400px] p-6 bg-card border-2 rounded-lg shadow-inner">
              <p className="text-lg leading-relaxed whitespace-pre-wrap">
                {transcript || (
                  <span className="text-muted-foreground italic">
                    Click "Start Broadcasting" and begin speaking...
                  </span>
                )}
              </p>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
};

export default Teacher;
