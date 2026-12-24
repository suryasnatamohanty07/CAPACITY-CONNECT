import React from 'react';
import { Accessibility, Contrast, Globe, RotateCcw, Subtitles, Type, Volume2, Mic, Sparkles } from 'lucide-react';
import { useAccessibility } from '../../context/AccessibilityContext';
import { useLanguage } from '../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { PageHeader, Badge } from '../../components/UIPrimitives';

const SCALES = [
  { id: 'sm', label: 'Small (14px)' },
  { id: 'md', label: 'Default (16px)' },
  { id: 'lg', label: 'Large (18px)' },
  { id: 'xl', label: 'Extra Large (20px)' },
];

export default function AccessibilitySettingsPage() {
  const { prefs, updatePrefs, speak, resetPrefs } = useAccessibility();
  const { language, setLanguage, languages } = useLanguage();
  const { user } = useAuth();
  const toast = useToast();
  const profileId = user?._id || user?.id;

  const toggle = (key, label) => {
    updatePrefs({ [key]: !prefs[key] }, profileId);
    toast.success(`${label} ${!prefs[key] ? 'enabled' : 'disabled'}`);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Accessibility & Inclusive Learning"
        subtitle="Customize typography, contrast, voice tools, captions, and language. Preferences persist across sessions and sync to your Supabase profile when signed in."
        actions={
          <button
            type="button"
            onClick={() => { resetPrefs(); toast.info('Accessibility settings reset to defaults.'); }}
            className="btn-secondary"
          >
            <RotateCcw className="h-4 w-4" /> Reset Defaults
          </button>
        }
      />

      <div className="grid gap-5 lg:grid-cols-2">
        <div className="dash-card space-y-5">
          <div className="flex items-center gap-2">
            <Type className="h-5 w-5 text-indigo-600" />
            <h2 className="text-base font-bold text-slate-900">Display & Reading Scale</h2>
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            {SCALES.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => { updatePrefs({ fontScale: s.id }, profileId); toast.success(`Text size set to ${s.label}`); }}
                className={`rounded-xl border px-3 py-3 text-sm font-semibold transition ${
                  prefs.fontScale === s.id
                    ? 'border-indigo-600 bg-indigo-50 text-indigo-700'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>

          <div className="space-y-3 border-t border-slate-100 pt-4">
            {[
              { key: 'highContrast', icon: Contrast, label: 'High Contrast Mode', desc: 'Applies high-contrast dark surfaces and yellow card outlines for improved legibility.' },
              { key: 'reducedMotion', icon: Accessibility, label: 'Reduced Motion', desc: 'Minimizes transitions and animations for vestibular comfort.' },
              { key: 'captionsEnabled', icon: Subtitles, label: 'Video & Voice Captions', desc: 'Shows live text transcripts during video lectures and AI Voice Tutor sessions.' },
              { key: 'simplifiedExplanations', icon: Sparkles, label: 'Simplified Explanations', desc: 'Requests plain-language, step-by-step summaries across AI tools.' },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.key} className="flex items-center justify-between gap-4 rounded-xl border border-slate-100 bg-slate-50/70 p-3.5">
                  <div className="flex items-start gap-3">
                    <Icon className="mt-0.5 h-5 w-5 shrink-0 text-indigo-600" />
                    <div>
                      <p className="text-sm font-bold text-slate-900">{item.label}</p>
                      <p className="text-xs text-slate-500">{item.desc}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={Boolean(prefs[item.key])}
                    onClick={() => toggle(item.key, item.label)}
                    className={`h-7 w-12 shrink-0 rounded-full transition ${prefs[item.key] ? 'bg-indigo-600' : 'bg-slate-300'}`}
                  >
                    <span className={`block h-5 w-5 rounded-full bg-white shadow transition ${prefs[item.key] ? 'translate-x-6' : 'translate-x-1'}`} />
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        <div className="space-y-5">
          <div className="dash-card space-y-4">
            <div className="flex items-center gap-2">
              <Globe className="h-5 w-5 text-teal-600" />
              <h2 className="text-base font-bold text-slate-900">Preferred Language (Multilingual)</h2>
            </div>
            <p className="text-xs text-slate-500">Applies to dashboard navigation, AI explanations, and voice tutor speech recognition.</p>
            <div className="grid grid-cols-3 gap-2.5">
              {languages.map((lang) => (
                <button
                  key={lang.code}
                  type="button"
                  onClick={() => { setLanguage(lang.code); toast.success(`Language changed to ${lang.label}`); }}
                  className={`rounded-xl border px-3 py-3 text-center transition ${
                    language === lang.code
                      ? 'border-teal-600 bg-teal-50 text-teal-800'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <p className="text-sm font-bold">{lang.native}</p>
                  <p className="text-[11px] text-slate-500">{lang.label}</p>
                </button>
              ))}
            </div>
          </div>

          <div className="dash-card space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Volume2 className="h-5 w-5 text-indigo-600" />
                <h2 className="text-base font-bold text-slate-900">Speech & Audio Tools</h2>
              </div>
              <Badge tone="emerald">WCAG Ready</Badge>
            </div>
            <div className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 p-3.5">
              <div className="flex items-center gap-2.5">
                <Volume2 className="h-4 w-4 text-slate-600" />
                <span className="text-sm font-semibold text-slate-800">Text-to-Speech (TTS)</span>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={Boolean(prefs.ttsEnabled)}
                onClick={() => toggle('ttsEnabled', 'Text-to-Speech')}
                className={`h-7 w-12 rounded-full transition ${prefs.ttsEnabled ? 'bg-indigo-600' : 'bg-slate-300'}`}
              >
                <span className={`block h-5 w-5 rounded-full bg-white shadow transition ${prefs.ttsEnabled ? 'translate-x-6' : 'translate-x-1'}`} />
              </button>
            </div>
            <div className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 p-3.5">
              <div className="flex items-center gap-2.5">
                <Mic className="h-4 w-4 text-slate-600" />
                <span className="text-sm font-semibold text-slate-800">Speech-to-Text (STT)</span>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={Boolean(prefs.sttEnabled)}
                onClick={() => toggle('sttEnabled', 'Speech-to-Text')}
                className={`h-7 w-12 rounded-full transition ${prefs.sttEnabled ? 'bg-indigo-600' : 'bg-slate-300'}`}
              >
                <span className={`block h-5 w-5 rounded-full bg-white shadow transition ${prefs.sttEnabled ? 'translate-x-6' : 'translate-x-1'}`} />
              </button>
            </div>
            <button
              type="button"
              onClick={() => speak('Welcome to Capacity Connect. Accessibility voice synthesis is active and ready.', language)}
              className="btn-primary w-full"
              disabled={!prefs.ttsEnabled}
            >
              <Volume2 className="h-4 w-4" /> Test Text-to-Speech Voice
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
