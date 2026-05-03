/**
 * Fingerspell resolver — maps a single character to a sign-language image.
 *
 * Drop your alphabet into `public/signs/letters/{a..z}.png` (or .svg).
 * Missing letters fall back to a placeholder so the UI never breaks.
 */

const LETTER_BASE = "/signs/letters";
const LETTER_EXT = "png"; // change to "svg" if you ship raster images

export const isSignableLetter = (char: string): boolean =>
  /^[a-zA-Z]$/.test(char);

export const signImageForLetter = (char: string): string => {
  const c = char.toLowerCase();
  if (!isSignableLetter(c)) return `${LETTER_BASE}/placeholder.svg`;
  // Files were uploaded with uppercase names (A.png…Z.png) and the CDN is
  // case-sensitive, so we request the uppercase variant.
  return `${LETTER_BASE}/${c.toUpperCase()}.${LETTER_EXT}`;
};

export const splitWordIntoSignableLetters = (word: string): string[] =>
  word
    .toLowerCase()
    .split("")
    .filter((c) => isSignableLetter(c));