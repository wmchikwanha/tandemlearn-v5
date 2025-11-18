/**
 * Sign Language Configuration
 * 
 * Phase 1: Demo keywords with placeholder illustrations
 * Phase 2: Will be expanded to 500+ signs with video
 * Phase 3: Real-time ZSL translation with API integration
 */

export const SIGN_KEYWORDS = [
  // Classroom basics
  'teacher',
  'student',
  'learn',
  'learning',
  'question',
  'answer',
  'help',
  'listen',
  'listening',
  'understand',
  'class',
  
  // Actions
  'read',
  'reading',
  'write',
  'writing',
  'think',
  'thinking',
  'remember',
  'practice',
  
  // Responses
  'yes',
  'no',
  'please',
  'thank you',
  'thanks',
  'good',
  'correct',
  'hello',
  'welcome',
] as const;

export type SignKeyword = typeof SIGN_KEYWORDS[number];

/**
 * Feature flags for future expansion
 */
export const SIGN_LANGUAGE_FEATURES = {
  // Current capabilities
  STATIC_IMAGES: true,
  KEYWORD_DETECTION: true,
  
  // Phase 2 features (to be enabled with funding)
  VIDEO_LIBRARY: false,
  ANIMATED_GIFS: false,
  
  // Phase 3 features (vision)
  REALTIME_TRANSLATION: false,
  API_INTEGRATION: false,
  OFFLINE_PACKS: false,
  BLUETOOTH_SYNC: false,
  
  // Analytics
  USAGE_TRACKING: false, // Enable when ready for analytics
} as const;

/**
 * Configuration for sign display behavior
 */
export const SIGN_DISPLAY_CONFIG = {
  DISPLAY_DURATION: 4000, // How long to show each sign (ms)
  FADE_DURATION: 300, // Fade in/out animation duration (ms)
  COOLDOWN_PERIOD: 4000, // Minimum time between detections (ms)
  MAX_RECENT_CONTEXT: 100, // Characters to analyze for keywords
} as const;
