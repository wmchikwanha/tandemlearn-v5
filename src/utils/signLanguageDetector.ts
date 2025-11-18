import { SIGN_KEYWORDS } from './signLanguageConfig';

let lastDetectedSign: string | null = null;
let lastDetectionTime: number = 0;
const DETECTION_COOLDOWN = 4000; // 4 seconds between detections

/**
 * Detects sign language keywords in transcript text
 * Returns the most recently detected keyword, with debouncing to avoid flickering
 */
export const detectSignKeyword = (transcriptText: string): string | null => {
  const now = Date.now();
  
  // Debounce: don't detect new signs during cooldown period
  if (now - lastDetectionTime < DETECTION_COOLDOWN) {
    return null;
  }

  // Get the last 100 characters of transcript for recent context
  const recentText = transcriptText.slice(-100).toLowerCase();
  
  // Find matching keywords (prioritize longer phrases first)
  const sortedKeywords = [...SIGN_KEYWORDS].sort((a, b) => b.length - a.length);
  
  for (const keyword of sortedKeywords) {
    // Use word boundary regex to match whole words only
    const regex = new RegExp(`\\b${keyword.toLowerCase()}\\b`, 'i');
    if (regex.test(recentText)) {
      // Avoid repeating the same sign immediately
      if (keyword !== lastDetectedSign || now - lastDetectionTime > DETECTION_COOLDOWN * 2) {
        lastDetectedSign = keyword;
        lastDetectionTime = now;
        console.log(`[Sign Language] Detected keyword: "${keyword}"`);
        return keyword;
      }
    }
  }

  return null;
};

/**
 * Reset detection state (useful when transcript is cleared)
 */
export const resetSignDetection = () => {
  lastDetectedSign = null;
  lastDetectionTime = 0;
};
