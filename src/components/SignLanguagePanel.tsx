import { useState, useEffect } from "react";
import { Badge } from "@/components/ui/badge";
import { Info } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { SignLanguageVideoViewer } from "./SignLanguageVideoViewer";

interface SignLanguagePanelProps {
  currentSign: string | null;
  isVisible: boolean;
  videoEnabled?: boolean;
  videoActive?: boolean;
  lessonId?: string;
}

export const SignLanguagePanel = ({ 
  currentSign, 
  isVisible, 
  videoEnabled = false,
  videoActive = false,
  lessonId
}: SignLanguagePanelProps) => {
  const [displayedSign, setDisplayedSign] = useState<string | null>(null);
  const [fadeIn, setFadeIn] = useState(false);

  useEffect(() => {
    if (currentSign && !videoEnabled) {
      setFadeIn(false);
      setTimeout(() => {
        setDisplayedSign(currentSign);
        setFadeIn(true);
      }, 100);

      // Auto-hide after 4 seconds
      const timer = setTimeout(() => {
        setFadeIn(false);
        setTimeout(() => setDisplayedSign(null), 300);
      }, 4000);

      return () => clearTimeout(timer);
    }
  }, [currentSign, videoEnabled]);

  if (!isVisible) return null;

  return (
    <div className="w-full lg:w-[40%] border-l border-border bg-muted/30 p-4 lg:p-6 flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <h3 className="text-lg font-semibold text-foreground">Sign Language</h3>
          {videoEnabled ? (
            <Badge variant="secondary" className="bg-green-500/10 text-green-600 border-green-500/20">
              Live Video
            </Badge>
          ) : (
            <Badge variant="secondary" className="bg-amber-500/10 text-amber-600 border-amber-500/20">
              Demo Mode
            </Badge>
          )}
        </div>
        <Dialog>
          <DialogTrigger asChild>
            <Button variant="ghost" size="icon" className="h-8 w-8">
              <Info className="h-4 w-4" />
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Sign Language Feature Roadmap</DialogTitle>
              <DialogDescription className="space-y-3 pt-2">
                <div>
                  <strong className="text-foreground">Phase 1 (Current):</strong>
                  <p>Demo with 20 common educational signs using placeholder illustrations.</p>
                </div>
                <div>
                  <strong className="text-foreground">Phase 2 (Funded):</strong>
                  <p>500+ sign video library with Zimbabwean Sign Language (ZSL) content.</p>
                </div>
                <div>
                  <strong className="text-foreground">Phase 3 (Vision):</strong>
                  <p>Full real-time ZSL translation with 3D avatar and offline capability via Bluetooth.</p>
                </div>
                <div className="pt-2 border-t">
                  <p className="text-sm">
                    This feature is designed for low-bandwidth rural environments and will be enhanced through partnerships with Zimbabwe Schools for the Deaf.
                  </p>
                </div>
              </DialogDescription>
            </DialogHeader>
          </DialogContent>
        </Dialog>
      </div>

      {/* Content Area */}
      {(videoEnabled || videoActive) && lessonId ? (
        <SignLanguageVideoViewer lessonId={lessonId} videoActive={videoActive} />
      ) : (
        <div className="flex-1 flex items-center justify-center">
          <div className={`transition-all duration-300 ${fadeIn ? 'opacity-100 scale-100' : 'opacity-0 scale-95'}`}>
            {displayedSign ? (
              <div className="text-center space-y-4">
                <div className="w-48 h-48 mx-auto bg-background rounded-lg border-2 border-primary/20 shadow-lg flex items-center justify-center p-4">
                  <img
                    src={`/signs/${displayedSign}.svg`}
                    alt={`Sign for ${displayedSign}`}
                    className="w-full h-full object-contain"
                    onError={(e) => {
                      e.currentTarget.src = '/signs/placeholder.svg';
                    }}
                  />
                </div>
                <div className="space-y-1">
                  <p className="text-2xl font-bold text-primary capitalize">{displayedSign}</p>
                  <p className="text-sm text-muted-foreground">Zimbabwean Sign Language</p>
                </div>
              </div>
            ) : (
              <div className="text-center space-y-4 opacity-50">
                <div className="w-48 h-48 mx-auto bg-background rounded-lg border-2 border-dashed border-muted-foreground/30 flex items-center justify-center">
                  <img
                    src="/signs/placeholder.svg"
                    alt="Waiting for signs"
                    className="w-32 h-32 object-contain opacity-40"
                  />
                </div>
                <p className="text-muted-foreground">Listening for keywords...</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Footer Info */}
      <div className="mt-4 text-xs text-muted-foreground text-center border-t pt-4">
        {videoEnabled 
          ? "Live sign language interpretation from the classroom"
          : "Signs appear automatically when keywords are detected in the transcript"
        }
      </div>
    </div>
  );
};
