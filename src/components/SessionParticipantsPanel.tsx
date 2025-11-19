import { useEffect, useState } from "react";
import { Card } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Mic, MicOff, Users } from "lucide-react";

interface Participant {
  id: string;
  user_id: string;
  display_name: string;
  is_unmuted: boolean;
  joined_at: string;
}

export const SessionParticipantsPanel = () => {
  const [participants, setParticipants] = useState<Participant[]>([]);
  const { toast } = useToast();

  useEffect(() => {
    loadParticipants();
    setupRealtimeSubscription();
  }, []);

  const loadParticipants = async () => {
    const { data, error } = await supabase
      .from('session_participants')
      .select('*')
      .eq('session_name', 'live_class')
      .order('display_name');

    if (error) {
      console.error("Error loading participants:", error);
      return;
    }

    setParticipants(data || []);
  };

  const setupRealtimeSubscription = () => {
    const channel = supabase
      .channel('session_participants_changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'session_participants',
          filter: 'session_name=eq.live_class'
        },
        () => {
          loadParticipants();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  };

  const toggleUnmute = async (participant: Participant) => {
    const { error } = await supabase
      .from('session_participants')
      .update({ is_unmuted: !participant.is_unmuted })
      .eq('id', participant.id);

    if (error) {
      toast({
        title: "Error",
        description: "Failed to update participant status",
        variant: "destructive",
      });
      return;
    }

    toast({
      title: participant.is_unmuted ? "Student Muted" : "Student Unmuted",
      description: `${participant.display_name} can ${!participant.is_unmuted ? 'now' : 'no longer'} contribute`,
    });
  };

  if (participants.length === 0) {
    return (
      <Card className="p-4 bg-muted/30">
        <div className="flex items-center gap-2 text-muted-foreground">
          <Users className="h-4 w-4" />
          <span className="text-sm">No students in session yet</span>
        </div>
      </Card>
    );
  }

  return (
    <Card className="p-4 space-y-3">
      <div className="flex items-center gap-2 mb-2">
        <Users className="h-5 w-5 text-primary" />
        <h3 className="font-semibold">Session Participants ({participants.length})</h3>
      </div>
      
      <div className="space-y-2 max-h-[300px] overflow-y-auto">
        {participants.map((participant) => (
          <div 
            key={participant.id}
            className="flex items-center justify-between p-2 rounded-lg bg-background border hover:border-primary/50 transition-colors"
          >
            <div className="flex items-center gap-2">
              {participant.is_unmuted ? (
                <Mic className="h-4 w-4 text-secondary" />
              ) : (
                <MicOff className="h-4 w-4 text-muted-foreground" />
              )}
              <span className="text-sm font-medium">{participant.display_name}</span>
            </div>
            
            <div className="flex items-center gap-2">
              <Switch
                checked={participant.is_unmuted}
                onCheckedChange={() => toggleUnmute(participant)}
              />
              <Label className="text-xs text-muted-foreground cursor-pointer">
                {participant.is_unmuted ? 'Unmuted' : 'Muted'}
              </Label>
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
};
