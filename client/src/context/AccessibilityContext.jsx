import React, { createContext, useContext, useEffect, useState } from 'react';
import { supabase } from '../services/supabaseClient';

const AccessibilityContext = createContext(null);

const DEFAULTS = {
  fontScale: 'md', // sm | md | lg | xl
  highContrast: false,
  reducedMotion: false,
  ttsEnabled: true,
  sttEnabled: true,
  captionsEnabled: true,
  simplifiedExplanations: false,
};

const FONT_PX = { sm: '14px', md: '16px', lg: '18px', xl: '20px' };

export function AccessibilityProvider({ children }) {
  const [prefs, setPrefs] = useState(() => {
    try {
      const raw = localStorage.getItem('cc_a11y');
      return raw ? { ...DEFAULTS, ...JSON.parse(raw) } : DEFAULTS;
    } catch (_) {
      return DEFAULTS;
    }
  });

  useEffect(() => {
    document.documentElement.style.fontSize = FONT_PX[prefs.fontScale] || '16px';
    document.documentElement.classList.toggle('cc-high-contrast', Boolean(prefs.highContrast));
    document.documentElement.classList.toggle('cc-reduced-motion', Boolean(prefs.reducedMotion));
    localStorage.setItem('cc_a11y', JSON.stringify(prefs));
  }, [prefs]);

  const updatePrefs = async (patch, profileId = null) => {
    const next = { ...prefs, ...patch };
    setPrefs(next);
    try {
      if (supabase && profileId) {
        const { data: sessionData } = await supabase.auth.getSession();
        if (sessionData?.session) {
          await supabase.from('accessibility_preferences').upsert({
            user_id: profileId,
            font_scale: next.fontScale,
            high_contrast: next.highContrast,
            reduced_motion: next.reducedMotion,
            tts_enabled: next.ttsEnabled,
            stt_enabled: next.sttEnabled,
            captions_enabled: next.captionsEnabled,
            simplified_explanations: next.simplifiedExplanations,
            updated_at: new Date().toISOString(),
          }, { onConflict: 'user_id' });
        }
      }
    } catch (_) {}
  };

  const speak = (text, lang = 'en') => {
    if (!prefs.ttsEnabled || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(String(text || ''));
    u.lang = lang === 'hi' ? 'hi-IN' : lang === 'or' ? 'or-IN' : 'en-IN';
    window.speechSynthesis.speak(u);
  };

  return (
    <AccessibilityContext.Provider value={{ prefs, updatePrefs, speak, resetPrefs: () => setPrefs(DEFAULTS) }}>
      {children}
    </AccessibilityContext.Provider>
  );
}

export function useAccessibility() {
  const ctx = useContext(AccessibilityContext);
  if (!ctx) return { prefs: DEFAULTS, updatePrefs: () => {}, speak: () => {}, resetPrefs: () => {} };
  return ctx;
}
