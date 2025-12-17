import { useState, useEffect, useRef, useCallback } from "react";
import {
  Room,
  RoomEvent,
  RemoteParticipant,
  RemoteTrackPublication,
  Track,
  ConnectionState,
} from "livekit-client";
import { Loader2, VideoOff, Wifi, WifiOff } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

interface SignLanguageVideoViewerProps {
  lessonId: string;
  videoActive: boolean;
}

export const SignLanguageVideoViewer = ({
  lessonId,
  videoActive,
}: SignLanguageVideoViewerProps) => {
  const [room, setRoom] = useState<Room | null>(null);
  const [isConnecting, setIsConnecting] = useState(false);
  const [isConnected, setIsConnected] = useState(false);
  const [hasVideoTrack, setHasVideoTrack] = useState(false);
  const [remoteParticipantCount, setRemoteParticipantCount] = useState(0);
  const [connectionState, setConnectionState] = useState<ConnectionState>(
    ConnectionState.Disconnected
  );
  const videoRef = useRef<HTMLVideoElement>(null);

  const connectToRoom = useCallback(async () => {
    if (!videoActive || isConnecting || isConnected) return;

    setIsConnecting(true);

    try {
      const { data: sessionData } = await supabase.auth.getSession();
      if (!sessionData.session) {
        throw new Error("Not authenticated");
      }

      const response = await supabase.functions.invoke("livekit-token", {
        body: { lessonId, role: "subscriber" },
      });

      if (response.error) {
        throw new Error(response.error.message || "Failed to get video token");
      }

      const { token, url } = response.data;

      const newRoom = new Room({
        adaptiveStream: true,
        dynacast: true,
      });

      newRoom.on(RoomEvent.ConnectionStateChanged, (state) => {
        setConnectionState(state);
        setIsConnected(state === ConnectionState.Connected);
      });

      newRoom.on(RoomEvent.TrackSubscribed, (track, publication, participant) => {
        console.log("Track subscribed:", track.kind);
        if (track.kind === Track.Kind.Video && videoRef.current) {
          track.attach(videoRef.current);
          setHasVideoTrack(true);
        }
      });

      newRoom.on(RoomEvent.TrackUnsubscribed, (track) => {
        if (track.kind === Track.Kind.Video) {
          track.detach();
          setHasVideoTrack(false);
        }
      });

      newRoom.on(RoomEvent.TrackPublished, (publication, participant) => {
        // When a track is published, subscribe to it
        console.log("Track published:", publication.kind, "subscribed:", publication.isSubscribed);
        if (publication.kind === Track.Kind.Video && !publication.isSubscribed) {
          publication.setSubscribed(true);
        }
      });

      newRoom.on(RoomEvent.ParticipantConnected, (participant) => {
        console.log("Participant connected:", participant.identity);
        setRemoteParticipantCount(newRoom.remoteParticipants.size);

        // Subscribe to all video tracks from the new participant
        participant.trackPublications.forEach((publication) => {
          if (publication.kind === Track.Kind.Video && !publication.isSubscribed) {
            try {
              publication.setSubscribed(true);
            } catch (e) {
              console.error("Failed to subscribe to published video track:", e);
            }
          }
        });
      });

      newRoom.on(RoomEvent.ParticipantDisconnected, (participant) => {
        console.log("Participant disconnected:", participant.identity);
        setRemoteParticipantCount(newRoom.remoteParticipants.size);
      });

      newRoom.on(RoomEvent.Disconnected, () => {
        setIsConnected(false);
        setHasVideoTrack(false);
        setRemoteParticipantCount(0);
      });

      await newRoom.connect(url, token);
      setRoom(newRoom);
      setRemoteParticipantCount(newRoom.remoteParticipants.size);
      console.log("Connected to room, remote participants:", newRoom.remoteParticipants.size);

      // Subscribe to existing video tracks from remote participants
      newRoom.remoteParticipants.forEach((participant) => {
        console.log("Checking participant:", participant.identity, "tracks:", participant.trackPublications.size);
        participant.trackPublications.forEach((publication) => {
          console.log("Publication:", publication.kind, "subscribed:", publication.isSubscribed, "track:", !!publication.track);
          if (publication.kind === Track.Kind.Video) {
            if (publication.track && videoRef.current) {
              // Track already subscribed, attach it
              publication.track.attach(videoRef.current);
              setHasVideoTrack(true);
            } else if (!publication.isSubscribed) {
              // Not subscribed yet, request subscription
              publication.setSubscribed(true);
            }
          }
        });
      });

    } catch (error) {
      console.error("Error connecting to video room:", error);
    } finally {
      setIsConnecting(false);
    }
  }, [lessonId, videoActive, isConnecting, isConnected]);

  const disconnectFromRoom = useCallback(async () => {
    if (room) {
      await room.disconnect();
      setRoom(null);
      setIsConnected(false);
      setHasVideoTrack(false);
    }
  }, [room]);

  // Connect when video becomes active
  useEffect(() => {
    if (videoActive && !isConnected && !isConnecting) {
      connectToRoom();
    } else if (!videoActive && isConnected) {
      disconnectFromRoom();
    }
  }, [videoActive, isConnected, isConnecting, connectToRoom, disconnectFromRoom]);

  // Cleanup on unmount / room change
  useEffect(() => {
    return () => {
      if (room) {
        room.disconnect();
      }
    };
  }, [room]);

  // Not active state
  if (!videoActive) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="text-center space-y-4 opacity-50">
          <div className="w-48 h-48 mx-auto bg-background rounded-lg border-2 border-dashed border-muted-foreground/30 flex items-center justify-center">
            <VideoOff className="w-16 h-16 text-muted-foreground/40" />
          </div>
          <p className="text-muted-foreground">Interpreter video not active</p>
        </div>
      </div>
    );
  }

  // Connecting state
  if (isConnecting) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="text-center space-y-4">
          <Loader2 className="w-12 h-12 mx-auto animate-spin text-primary" />
          <p className="text-muted-foreground">Connecting to interpreter...</p>
        </div>
      </div>
    );
  }

  // Reconnecting state
  if (connectionState === ConnectionState.Reconnecting) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="text-center space-y-4">
          <WifiOff className="w-12 h-12 mx-auto text-amber-500 animate-pulse" />
          <p className="text-amber-600">Reconnecting...</p>
        </div>
      </div>
    );
  }

  // Connected but no interpreter connected yet
  if (isConnected && remoteParticipantCount === 0) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="text-center space-y-4">
          <div className="w-48 h-48 mx-auto bg-background rounded-lg border-2 border-dashed border-muted-foreground/30 flex items-center justify-center">
            <VideoOff className="w-12 h-12 text-muted-foreground/50" />
          </div>
          <p className="text-muted-foreground">Interpreter not connected</p>
        </div>
      </div>
    );
  }

  // Connected but waiting for video track
  if (isConnected && !hasVideoTrack) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="text-center space-y-4">
          <div className="w-48 h-48 mx-auto bg-background rounded-lg border-2 border-primary/20 flex items-center justify-center">
            <Loader2 className="w-12 h-12 animate-spin text-primary/50" />
          </div>
          <p className="text-muted-foreground">Waiting for interpreter video...</p>
        </div>
      </div>
    );
  }

  // Video display
  return (
    <div className="flex-1 flex items-center justify-center">
      <div className="relative w-full max-w-md aspect-video bg-black rounded-lg overflow-hidden shadow-lg">
        <video
          ref={videoRef}
          autoPlay
          playsInline
          className="w-full h-full object-contain"
        />
        {hasVideoTrack && (
          <div className="absolute top-2 left-2 flex items-center gap-1.5 bg-black/60 text-white text-xs px-2 py-1 rounded">
            <span className="w-2 h-2 bg-red-500 rounded-full animate-pulse" />
            LIVE
          </div>
        )}
      </div>
    </div>
  );
};
