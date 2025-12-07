import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';

type FontSize = 'normal' | 'large' | 'extra-large';

interface AccessibilityContextType {
  fontSize: FontSize;
  setFontSize: (size: FontSize) => void;
}

const AccessibilityContext = createContext<AccessibilityContextType | undefined>(undefined);

const FONT_SIZE_KEY = 'tandem-accessibility-font-size';

const fontSizeClasses: Record<FontSize, string> = {
  'normal': 'text-base',
  'large': 'text-lg',
  'extra-large': 'text-xl'
};

const fontSizeMultipliers: Record<FontSize, number> = {
  'normal': 1,
  'large': 1.25,
  'extra-large': 1.5
};

export const AccessibilityProvider = ({ children }: { children: ReactNode }) => {
  const [fontSize, setFontSizeState] = useState<FontSize>('normal');

  useEffect(() => {
    // Load saved preference
    const saved = localStorage.getItem(FONT_SIZE_KEY) as FontSize;
    if (saved && ['normal', 'large', 'extra-large'].includes(saved)) {
      setFontSizeState(saved);
      applyFontSize(saved);
    }
  }, []);

  const applyFontSize = (size: FontSize) => {
    const multiplier = fontSizeMultipliers[size];
    document.documentElement.style.setProperty('--font-size-multiplier', String(multiplier));
    document.documentElement.setAttribute('data-font-size', size);
  };

  const setFontSize = (size: FontSize) => {
    setFontSizeState(size);
    localStorage.setItem(FONT_SIZE_KEY, size);
    applyFontSize(size);
  };

  return (
    <AccessibilityContext.Provider value={{ fontSize, setFontSize }}>
      {children}
    </AccessibilityContext.Provider>
  );
};

export const useAccessibility = () => {
  const context = useContext(AccessibilityContext);
  if (!context) {
    throw new Error('useAccessibility must be used within an AccessibilityProvider');
  }
  return context;
};

export { fontSizeClasses };
