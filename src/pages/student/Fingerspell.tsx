import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Play, Square } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FingerspellDisplay } from "@/components/FingerspellDisplay";
import { splitWordIntoSignableLetters } from "@/utils/fingerspell";

const ALPHABET = "abcdefghijklmnopqrstuvwxyz".split("");

const FingerspellPage = () => {
  const navigate = useNavigate();
  const [text, setText] = useState("");
  const [highlight, setHighlight] = useState<number | undefined>(undefined);
  const [playing, setPlaying] = useState(false);
  const timerRef = useRef<number | null>(null);

  const stopPlayback = () => {
    if (timerRef.current) window.clearTimeout(timerRef.current);
    timerRef.current = null;
    setPlaying(false);
    setHighlight(undefined);
  };

  useEffect(() => () => stopPlayback(), []);

  const playThrough = () => {
    const letters = splitWordIntoSignableLetters(text);
    if (letters.length === 0) return;
    setPlaying(true);
    let i = 0;
    const tick = () => {
      setHighlight(i);
      i += 1;
      if (i < letters.length) {
        timerRef.current = window.setTimeout(tick, 700);
      } else {
        timerRef.current = window.setTimeout(stopPlayback, 700);
      }
    };
    tick();
  };

  const appendLetter = (letter: string) => {
    setText((prev) => (prev + letter).slice(0, 40));
  };

  return (
    <main className="min-h-screen bg-background">
      <header className="border-b bg-card">
        <div className="container mx-auto px-4 py-4 flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => navigate("/student")}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-xl font-bold text-foreground">Learn to Fingerspell</h1>
            <p className="text-xs text-muted-foreground">
              Type a word or tap a letter to see the sign.
            </p>
          </div>
        </div>
      </header>

      <div className="container mx-auto max-w-2xl p-4 sm:p-6 space-y-4">
        <FingerspellDisplay
          value={text}
          onChange={setText}
          highlightIndex={highlight}
        />

        <div className="flex gap-2">
          {!playing ? (
            <Button onClick={playThrough} disabled={!text.trim()} className="gap-2">
              <Play className="h-4 w-4" /> Play through
            </Button>
          ) : (
            <Button onClick={stopPlayback} variant="secondary" className="gap-2">
              <Square className="h-4 w-4" /> Stop
            </Button>
          )}
          <Button variant="outline" onClick={() => setText("")} disabled={!text}>
            Clear
          </Button>
        </div>

        <section className="space-y-2">
          <h2 className="text-sm font-medium text-muted-foreground">Tap a letter</h2>
          <div className="grid grid-cols-7 sm:grid-cols-9 gap-2">
            {ALPHABET.map((l) => (
              <Button
                key={l}
                variant="outline"
                size="sm"
                className="uppercase font-bold"
                onClick={() => appendLetter(l)}
              >
                {l}
              </Button>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
};

export default FingerspellPage;