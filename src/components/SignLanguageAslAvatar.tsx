import { useEffect, useRef, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Info } from "lucide-react";
import {
  type AslPlaybackEvent,
  prewarmAslAssets,
  subscribeAslPlayback,
} from "@/utils/aslPlayer";

interface SignLanguageAslAvatarProps {
  sentence?: string | null;
}

/**
 * ASL Bridge avatar — renders an ordered queue of pre-recorded ASL clips and
 * automatically fingerspells unknown words. Driven by the global aslPlayer
 * queue (subscribed via subscribeAslPlayback).
 *
 * Honest UX: when fingerspelling, a "[fingerspelled]" badge is shown so the
 * student knows this is a letter-by-letter transliteration, not a native
 * ASL sign for the whole word.
 */
export const SignLanguageAslAvatar = ({ sentence = null }: SignLanguageAslAvatarProps) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [event, setEvent] = useState<AslPlaybackEvent | null>(null);
  const [videoFailed, setVideoFailed] = useState(false);

  useEffect(() => {
    prewarmAslAssets();
    const unsub = subscribeAslPlayback((e) => {
      setEvent(e);
      setVideoFailed(false);
    });
    return () => {
      unsub();
    };
  }, []);

  useEffect(() => {
    const v = videoRef.current;
    if (!v || !event) return;
    v.src = event.src;
    v.currentTime = 0;
    const playPromise = v.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(() => {/* autoplay blocked or asset missing — handled by onError */});
    }
  }, [event]);

  return (
    <div className="flex-1 flex items-center justify-center">
      <div className="text-center space-y-3 w-full max-w-[260px]">
        <div className="relative w-48 h-48 mx-auto bg-background rounded-lg border-2 border-primary/20 shadow-lg overflow-hidden">
          {event && !videoFailed ? (
            <video
              ref={videoRef}
              className="w-full h-full object-contain bg-muted"
              muted
              playsInline
              autoPlay
              onError={() => setVideoFailed(true)}
            />
          ) : event && videoFailed ? (
            <div className="w-full h-full flex flex-col items-center justify-center bg-muted/40 p-2">
              <p className="text-4xl font-bold text-primary uppercase">{event.token}</p>
              <p className="text-[10px] text-muted-foreground mt-1">clip unavailable</p>
            </div>
          ) : (
            <div className="w-full h-full flex items-center justify-center opacity-60">
              <img
                src="/signs/placeholder.svg"
                alt="Waiting for speech"
                className="w-24 h-24 object-contain opacity-50"
              />
            </div>
          )}

          {event?.fingerspelled && (
            <Badge
              variant="secondary"
              className="absolute top-1 right-1 text-[10px] bg-warning/15 text-warning border-warning/30"
            >
              fingerspelled
            </Badge>
          )}
        </div>

        {event ? (
          <div className="space-y-0.5">
            <p className="text-lg font-bold text-primary capitalize inline-flex items-center gap-1">
              {event.word}
              {event.fingerspelled && event.totalInWord > 1 && (
                <span className="ml-1 text-xs text-muted-foreground">
                  ({event.index + 1}/{event.totalInWord})
                </span>
              )}
              {(event.source || event.license) && (
                <TooltipProvider delayDuration={150}>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <button
                        type="button"
                        aria-label={`Clip credit: ${event.source ?? 'Unknown source'}${event.license ? `, ${event.license}` : ''}`}
                        className="inline-flex items-center justify-center rounded-full text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        <Info className="h-3 w-3" />
                      </button>
                    </TooltipTrigger>
                    <TooltipContent side="top" className="text-xs max-w-[220px]">
                      <div className="space-y-0.5">
                        {event.source && (
                          <div><span className="font-medium">Source:</span> {event.source}</div>
                        )}
                        {event.license && (
                          <div><span className="font-medium">License:</span> {event.license}</div>
                        )}
                        <div className="text-muted-foreground/80 pt-0.5">
                          {event.fingerspelled ? 'Fingerspelled letter clip' : 'Whole-word ASL clip'}
                        </div>
                      </div>
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              )}
            </p>
            <p className="text-xs text-muted-foreground">ASL Bridge — transliteration</p>
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">Listening for speech…</p>
        )}

        {sentence && (
          <p className="text-xs text-muted-foreground line-clamp-2">"{sentence}"</p>
        )}
      </div>
    </div>
  );
};