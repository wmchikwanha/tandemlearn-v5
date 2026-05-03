import { useMemo, useState } from "react";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  signImageForLetter,
  splitWordIntoSignableLetters,
} from "@/utils/fingerspell";

interface FingerspellDisplayProps {
  /** Optional controlled value. If omitted the component manages its own input. */
  value?: string;
  onChange?: (value: string) => void;
  placeholder?: string;
  label?: string;
  /** Index (within the signable-letter sequence) to highlight. */
  highlightIndex?: number;
  /** Hide the input and only render the sign grid. */
  readOnly?: boolean;
}

/**
 * Type a letter or word — see the matching sign-language image(s).
 * Pure lookup: `public/signs/letters/{a..z}.png`.
 */
export const FingerspellDisplay = ({
  value,
  onChange,
  placeholder = "Type a letter or word…",
  label = "Fingerspell",
  highlightIndex,
  readOnly = false,
}: FingerspellDisplayProps) => {
  const [internal, setInternal] = useState("");
  const text = value ?? internal;

  const letters = useMemo(() => splitWordIntoSignableLetters(text), [text]);

  const handleChange = (next: string) => {
    if (onChange) onChange(next);
    else setInternal(next);
  };

  return (
    <Card className="p-4 space-y-4">
      {!readOnly && (
      <div className="space-y-2">
        <Label htmlFor="fingerspell-input" className="text-sm font-medium">
          {label}
        </Label>
        <Input
          id="fingerspell-input"
          value={text}
          onChange={(e) => handleChange(e.target.value)}
          placeholder={placeholder}
          maxLength={40}
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
        />
      </div>
      )}

      {letters.length === 0 ? (
        <p className="text-sm text-muted-foreground text-center py-6">
          Start typing to see signs.
        </p>
      ) : (
        <div
          className="flex flex-wrap gap-3 justify-center"
          aria-label={`Sign language spelling for ${text}`}
        >
          {letters.map((letter, i) => (
            <figure
              key={`${letter}-${i}`}
              className={`flex flex-col items-center gap-1 transition-transform ${
                highlightIndex === i ? "scale-110" : ""
              }`}
            >
              <div
                className={`w-20 h-20 sm:w-24 sm:h-24 rounded-md border-2 bg-background flex items-center justify-center p-2 shadow-sm ${
                  highlightIndex === i
                    ? "border-accent ring-4 ring-accent/40"
                    : "border-primary/20"
                }`}
              >
                <img
                  src={signImageForLetter(letter)}
                  alt={`Sign for letter ${letter.toUpperCase()}`}
                  className="w-full h-full object-contain"
                  loading="lazy"
                  onError={(e) => {
                    e.currentTarget.src = "/signs/placeholder.png";
                  }}
                />
              </div>
              <figcaption
                className={`text-sm font-bold uppercase ${
                  highlightIndex === i ? "text-accent" : "text-primary"
                }`}
              >
                {letter}
              </figcaption>
            </figure>
          ))}
        </div>
      )}
    </Card>
  );
};

export default FingerspellDisplay;