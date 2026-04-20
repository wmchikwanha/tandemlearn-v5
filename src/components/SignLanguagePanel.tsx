import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Info, Hand } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { ClassroomVideoGrid } from "./ClassroomVideoGrid";
import { SignLanguageAvatar } from "./SignLanguageAvatar";
import { SIGN_PROVIDER_CONFIG } from "@/utils/signLanguageConfig";
import { useActiveSignProvider } from "@/hooks/useActiveSignProvider";
import { getAslAttribution, type AslAttributionSummary } from "@/utils/aslPlayer";
import { useAccessibility } from "@/contexts/AccessibilityContext";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

interface SignLanguagePanelProps {
  currentSign: string | null;
  currentSentence?: string | null;
  isVisible: boolean;
  videoEnabled?: boolean;
  videoActive?: boolean;
  lessonId?: string;
}

export const SignLanguagePanel = ({ 
  currentSign, 
  currentSentence = null,
  isVisible, 
  videoEnabled = false,
  videoActive = false,
  lessonId
}: SignLanguagePanelProps) => {
  const provider = useActiveSignProvider();
  const config = SIGN_PROVIDER_CONFIG[provider];
  const isAiProvider = provider !== 'local';
  const isAslBridge = provider === 'asl-bridge';
  const { dataSaver } = useAccessibility();
  const [attribution, setAttribution] = useState<AslAttributionSummary | null>(null);

  useEffect(() => {
    if (!isAslBridge) return;
    let cancelled = false;
    getAslAttribution().then((a) => { if (!cancelled) setAttribution(a); });
    return () => { cancelled = true; };
  }, [isAslBridge]);

  if (!isVisible) return null;

  return (
    <div className="w-full h-[50vh] lg:h-[60vh] border border-border rounded-lg bg-muted/30 p-3 flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <h3 className="text-sm font-semibold text-foreground">Sign Language</h3>
          {videoEnabled ? (
            <Badge variant="secondary" className="bg-green-500/10 text-green-600 border-green-500/20">
              Live Video
            </Badge>
          ) : isAslBridge ? (
            <Badge variant="secondary" className="bg-primary/10 text-primary border-primary/20">
              ASL Bridge
            </Badge>
          ) : isAiProvider ? (
            <Badge variant="secondary" className="bg-blue-500/10 text-blue-600 border-blue-500/20">
              AI Avatar
            </Badge>
          ) : (
            <Badge variant="secondary" className="bg-amber-500/10 text-amber-600 border-amber-500/20">
              Local Signs
            </Badge>
          )}
          {dataSaver && isAslBridge && (
            <TooltipProvider delayDuration={200}>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Badge
                    variant="secondary"
                    className="bg-orange-500/10 text-orange-600 border-orange-500/20 gap-1 cursor-help"
                  >
                    <Hand className="h-3 w-3" />
                    Low Data
                  </Badge>
                </TooltipTrigger>
                <TooltipContent side="bottom" className="max-w-xs">
                  <p className="text-xs">
                    Data-Saver is on. Word-clip downloads are skipped — every word is fingerspelled letter
                    by letter from the pre-cached ASL alphabet to save bandwidth.
                  </p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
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
                  <p>Local keyword signs with 20+ common educational terms. Provider: {config.name}</p>
                </div>
                <div>
                  <strong className="text-foreground">Phase 1.5 (ASL Bridge):</strong>
                  <p>
                    American Sign Language video clips with automatic letter-by-letter
                    fingerspelling fallback for unknown words. This is a transliteration
                    in English word order, not native ASL grammar — a bridge to enable
                    deaf students to follow non-signing teachers while Zimbabwean Sign
                    Language support is being built with SignVrse. Real ASL/ZSL signers
                    should still be the primary teachers where possible.
                  </p>
                </div>
                <div>
                  <strong className="text-foreground">Phase 2 (Funded):</strong>
                  <p>AI avatar integration (Sign-Speak or Signvrse) for full sentence translation.</p>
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
                {isAslBridge && attribution && (
                  <div className="pt-2 border-t space-y-2">
                    <strong className="text-foreground text-sm">Clip Credits</strong>
                    <p className="text-xs text-muted-foreground">
                      {attribution.totalWords} word clip{attribution.totalWords === 1 ? '' : 's'} in dictionary, sourced from public-domain & Creative-Commons libraries:
                    </p>
                    <ul className="space-y-1.5">
                      {attribution.bySource.map((b) => (
                        <li key={`${b.source}-${b.license}`} className="text-xs">
                          <span className="font-medium text-foreground">{b.source}</span>
                          <span className="text-muted-foreground"> · {b.license} · {b.count} clip{b.count === 1 ? '' : 's'}</span>
                          {b.samples.length > 0 && (
                            <span className="block text-muted-foreground/80 italic">
                              e.g. {b.samples.join(', ')}
                            </span>
                          )}
                        </li>
                      ))}
                    </ul>
                    {attribution.attribution && (
                      <p className="text-[11px] text-muted-foreground/80 pt-1">{attribution.attribution}</p>
                    )}
                    <p className="text-[11px] text-muted-foreground/80">
                      Fingerspelling fallback uses the same sources for the 26-letter ASL alphabet.
                    </p>
                  </div>
                )}
              </DialogDescription>
            </DialogHeader>
          </DialogContent>
        </Dialog>
      </div>

      {/* Content Area */}
      {lessonId ? (
        <div className="flex-1 min-h-0">
          {/* Multi-feed grid: shows teacher/interpreter + any student who currently has the floor */}
          <ClassroomVideoGrid lessonId={lessonId} active={true} />
        </div>
      ) : (
        <SignLanguageAvatar 
          keyword={currentSign} 
          sentence={currentSentence}
        />
      )}
    </div>
  );
};
