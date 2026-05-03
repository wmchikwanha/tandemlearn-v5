/**
 * Fingerspell resolver — maps a single character to a sign-language image.
 *
 * Drop your alphabet into `public/signs/letters/{a..z}.svg` (or .png).
 * Missing letters fall back to a placeholder so the UI never breaks.
 */

const LETTER_BASE = "/signs/letters";
const LETTER_EXT = "svg"; // change to "png" if you ship raster images

export const isSignableLetter = (char: string): boolean =>
  /^[a-zA-Z]$/.test(char);

export const signImageForLetter = (char: string): string => {
  const c = char.toLowerCase();
  if (!isSignableLetter(c)) return `${LETTER_BASE}/placeholder.svg`;
  return `${LETTER_BASE}/${c}.${LETTER_EXT}`;
};

export const splitWordIntoSignableLetters = (word: string): string[] =>
  word
    .toLowerCase()
    .split("")
    .filter((c) => isSignableLetter(c));