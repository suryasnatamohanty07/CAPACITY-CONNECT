import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  SkipBack,
  SkipForward,
  Subtitles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import virtualClassroom from '../assets/virtual-classroom.jpg';
import promoAi from '../assets/promo-scene-ai.jpg';
import promoTrainer from '../assets/promo-scene-trainer.jpg';
import promoAnalytics from '../assets/promo-scene-analytics.jpg';
import promoCerts from '../assets/promo-scene-certs.jpg';
import { useLanguage } from '../context/LanguageContext';

const MIN_SCENE_MS = 7500;
const SPEECH_LANG = { en: 'en-US', hi: 'hi-IN', or: 'or-IN' };

const estimateSceneMs = (text = '') => {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  // ~2.15 words/sec at rate 0.96 + 1.5s natural reading/transition buffer
  return Math.max(MIN_SCENE_MS, Math.ceil((words / 2.15) * 1000) + 1500);
};

export default function PlatformVideoPlayer({ stats = {}, ctaTo = '/register' }) {
  const { language } = useLanguage();
  const containerRef = useRef(null);
  const timerRef = useRef(null);
  const advanceRef = useRef(null);
  const tickRef = useRef(null);
  const utteranceRef = useRef(null);

  const [started, setStarted] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [ended, setEnded] = useState(false);
  const [sceneIdx, setSceneIdx] = useState(0);
  const [sceneProgress, setSceneProgress] = useState(0); // 0..1
  const [muted, setMuted] = useState(false);
  const [showCaptions, setShowCaptions] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const scenes = useMemo(() => {
    const t = stats.totalTrainees ?? 10;
    const tr = stats.totalTrainers ?? 5;
    const c = stats.availableCourses ?? 8;
    const certs = stats.certificationsIssued ?? 6;
    return [
      {
        id: 'intro',
        chapter: '01 • Overview',
        title: 'Capacity Connect',
        headline: 'Empowering Skills. Transforming Careers.',
        image: virtualClassroom,
        zoomFrom: 1.0,
        zoomTo: 1.1,
        accent: '#3aa17e',
        narration:
          'Welcome to Capacity Connect — a unified, AI-powered digital learning and workforce capacity building platform connecting trainees, trainers, and administrators.',
      },
      {
        id: 'trainee',
        chapter: '02 • Trainee Workspace',
        title: 'AI Learning & Voice Tutor',
        headline: 'Learn, Practice & Track Real Progress',
        image: promoAi,
        zoomFrom: 1.08,
        zoomTo: 1.0,
        accent: '#6366f1',
        narration:
          'Trainees explore curated courses, complete timed assessments with auto-save and instant server-side scoring, chat with the AI Assistant and Voice Tutor, and monitor mastery analytics.',
      },
      {
        id: 'trainer',
        chapter: '03 • Trainer Studio',
        title: 'Guided Mentorship & Skills',
        headline: 'Verify Competencies & Lead Live Sessions',
        image: promoTrainer,
        zoomFrom: 1.0,
        zoomTo: 1.09,
        accent: '#f58a1f',
        narration:
          'Expert trainers manage cohorts, conduct live sessions with QR attendance, share structured resources, and verify practical learner competencies from one clean workspace.',
      },
      {
        id: 'admin',
        chapter: '04 • Admin Command',
        title: 'Workforce Intelligence & ROI',
        headline: 'Data-Backed Decisions Across Every Team',
        image: promoAnalytics,
        zoomFrom: 1.07,
        zoomTo: 1.0,
        accent: '#14b8a6',
        narration:
          'Administrators track live Supabase metrics, organizational skills heatmaps, training ROI, dropout risk alerts, and workforce scenario plans in real time.',
      },
      {
        id: 'certs',
        chapter: '05 • Verified Credentials',
        title: 'QR-Verified Certifications',
        headline: 'Tamper-Evident Achievements You Can Share',
        image: promoCerts,
        zoomFrom: 1.0,
        zoomTo: 1.08,
        accent: '#f59e0b',
        narration:
          'Every completed course issues a unique digital certificate and verifiable skill credential with a QR code anyone can authenticate publicly in a single click.',
      },
      {
        id: 'impact',
        chapter: '06 • Live Impact',
        title: 'Built For Real Organizations',
        headline: `${t} Trainees • ${tr} Trainers • ${c} Courses • ${certs} Certificates`,
        image: virtualClassroom,
        zoomFrom: 1.05,
        zoomTo: 1.12,
        accent: '#3aa17e',
        isOutro: true,
        narration: `Today Capacity Connect powers ${t} trainees, ${tr} registered trainers, ${c} courses, and ${certs} issued certifications. Sign up now and launch your workspace.`,
      },
    ];
  }, [stats.totalTrainees, stats.totalTrainers, stats.availableCourses, stats.certificationsIssued]);

  const active = scenes[sceneIdx];

  const voicesRef = useRef([]);

  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const loadVoices = () => {
      voicesRef.current = window.speechSynthesis.getVoices() || [];
    };
    loadVoices();
    window.speechSynthesis.addEventListener?.('voiceschanged', loadVoices);
    return () => window.speechSynthesis.removeEventListener?.('voiceschanged', loadVoices);
  }, []);

  const pickFemaleVoice = (targetLang) => {
    const list = voicesRef.current?.length
      ? voicesRef.current
      : typeof window !== 'undefined' && 'speechSynthesis' in window
        ? window.speechSynthesis.getVoices() || []
        : [];
    if (!list.length) return null;

    const langPrefix = (targetLang || 'en-US').toLowerCase().split('-')[0];
    const femaleHints = [
      'google uk english female',
      'aria',
      'jenny',
      'neerja',
      'swara',
      'heera',
      'kalpana',
      'zira',
      'hazel',
      'susan',
      'sonia',
      'libby',
      'natasha',
      'emma',
      'samantha',
      'karen',
      'moira',
      'tessa',
      'victoria',
      'veena',
      'lekha',
      'raveena',
      'aditi',
      'salli',
      'joanna',
      'kendra',
      'female',
    ];
    const maleHints = ['david', 'mark', 'guy', 'george', 'daniel', 'ravi', 'prabhat', 'madhur', 'richard', 'alex', 'fred', 'male'];

    const isFemale = (v) => femaleHints.some((h) => v.name.toLowerCase().includes(h));
    const isNotMale = (v) => !maleHints.some((h) => v.name.toLowerCase().includes(h));
    const matchesLang = (v) => v.lang?.toLowerCase().startsWith(langPrefix);

    return (
      list.find((v) => matchesLang(v) && isFemale(v)) ||
      list.find((v) => matchesLang(v) && isNotMale(v) && /natural|neural|online/i.test(v.name)) ||
      list.find((v) => v.lang?.toLowerCase().startsWith('en') && isFemale(v)) ||
      list.find((v) => matchesLang(v) && isNotMale(v)) ||
      list.find((v) => isFemale(v)) ||
      list.find((v) => matchesLang(v)) ||
      list[0]
    );
  };

  const sceneDurations = useMemo(
    () => scenes.map((s) => estimateSceneMs(s.narration)),
    [scenes]
  );
  const activeDurationMs = sceneDurations[sceneIdx] || MIN_SCENE_MS;

  const stopSpeech = () => {
    utteranceRef.current = null;
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  };

  const speakText = (text, onComplete) => {
    if (muted || typeof window === 'undefined' || !('speechSynthesis' in window)) {
      return false;
    }
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    const targetLang = SPEECH_LANG[language] || 'en-US';
    const voice = pickFemaleVoice(targetLang);
    if (voice) {
      u.voice = voice;
      u.lang = voice.lang || targetLang;
    } else {
      u.lang = targetLang;
    }
    u.rate = 0.96;
    u.pitch = 1.08;
    u.volume = 1;
    let finished = false;
    const done = () => {
      if (finished) return;
      finished = true;
      if (utteranceRef.current === u) utteranceRef.current = null;
      onComplete?.();
    };
    u.onend = done;
    u.onerror = done;
    utteranceRef.current = u; // Prevent Chrome GC dropping onend callback
    window.speechSynthesis.speak(u);
    return true;
  };

  useEffect(() => {
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFs);
    return () => {
      document.removeEventListener('fullscreenchange', onFs);
      clearTimeout(timerRef.current);
      clearTimeout(advanceRef.current);
      clearInterval(tickRef.current);
      stopSpeech();
    };
  }, []);

  // Wait for the FULL spoken sentence to finish before advancing to the next scene
  useEffect(() => {
    clearTimeout(timerRef.current);
    clearTimeout(advanceRef.current);
    clearInterval(tickRef.current);

    if (!playing || !started) {
      stopSpeech();
      return;
    }

    let cancelled = false;
    let advanced = false;
    const estMs = sceneDurations[sceneIdx] || MIN_SCENE_MS;
    const startTime = Date.now();
    setSceneProgress(0);

    const advanceToNext = () => {
      if (cancelled || advanced) return;
      advanced = true;
      clearTimeout(timerRef.current);
      clearInterval(tickRef.current);
      setSceneProgress(1);
      if (sceneIdx < scenes.length - 1) {
        setSceneIdx((i) => i + 1);
      } else {
        setPlaying(false);
        setEnded(true);
      }
    };

    const speaking = speakText(scenes[sceneIdx].narration, () => {
      if (cancelled || advanced) return;
      // Natural 500ms breath pause after the last word before switching scenes
      advanceRef.current = setTimeout(advanceToNext, 500);
    });

    tickRef.current = setInterval(() => {
      const elapsed = Date.now() - startTime;
      const raw = elapsed / estMs;
      // While waiting for speech onend, cap smoothly at 97% so the bar never stops early
      setSceneProgress(speaking ? Math.min(0.97, raw) : Math.min(1, raw));
    }, 80);

    // If muted/unavailable, advance at reading pace. If speaking, only use a long safety timeout
    // in case a browser silently stalls speechSynthesis.onend.
    timerRef.current = setTimeout(advanceToNext, speaking ? estMs + 15000 : estMs);

    return () => {
      cancelled = true;
      clearTimeout(timerRef.current);
      clearTimeout(advanceRef.current);
      clearInterval(tickRef.current);
      stopSpeech();
    };
  }, [playing, sceneIdx, started, muted, language, sceneDurations]);

  const startOrToggle = () => {
    if (!started || ended) {
      setStarted(true);
      setEnded(false);
      setSceneIdx(0);
      setSceneProgress(0);
      setPlaying(true);
    } else {
      setPlaying((p) => !p);
    }
  };

  const goScene = (idx) => {
    const clamped = Math.max(0, Math.min(scenes.length - 1, idx));
    setStarted(true);
    setEnded(false);
    setSceneIdx(clamped);
    setSceneProgress(0);
    setPlaying(true);
  };

  const replay = () => {
    setStarted(true);
    setEnded(false);
    setSceneIdx(0);
    setSceneProgress(0);
    setPlaying(true);
  };

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) await containerRef.current?.requestFullscreen?.();
      else await document.exitFullscreen?.();
    } catch (_) {}
  };

  const totalMs = sceneDurations.reduce((sum, ms) => sum + ms, 0);
  const completedMs = sceneDurations.slice(0, sceneIdx).reduce((sum, ms) => sum + ms, 0);
  const totalSecs = Math.round(totalMs / 1000);
  const currentSecs = Math.min(
    totalSecs,
    Math.round((completedMs + sceneProgress * activeDurationMs) / 1000)
  );
  const fmt = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

  return (
    <div
      ref={containerRef}
      className="relative mx-auto mb-16 max-w-5xl overflow-hidden rounded-[2rem] border-4 border-white/10 bg-[#141512] shadow-2xl"
    >
      <div className="relative aspect-[16/8] w-full overflow-hidden bg-[#141512]">
        {/* Animated AI-generated scene layer with smooth Ken Burns zoom */}
        <AnimatePresence mode="wait">
          <motion.div
            key={active.id}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.7 }}
            className="absolute inset-0"
          >
            <motion.img
              src={active.image}
              alt={active.title}
              initial={{ scale: active.zoomFrom }}
              animate={{ scale: playing ? active.zoomTo : active.zoomFrom }}
              transition={{ duration: activeDurationMs / 1000, ease: 'linear' }}
              className="h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-black/25" />
          </motion.div>
        </AnimatePresence>

        {/* Idle poster overlay before first play */}
        {!started && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/25 px-4 text-center">
            <button
              type="button"
              onClick={startOrToggle}
              className="group flex h-20 w-20 items-center justify-center rounded-full bg-white/95 text-[#1d1e1b] shadow-2xl transition hover:scale-110 hover:bg-[#f58a1f] hover:text-white"
              aria-label="Play AI-narrated Capacity Connect walkthrough video"
            >
              <Play className="ml-1 h-8 w-8 fill-current" />
            </button>
            <span className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-black/60 px-4 py-1.5 text-xs font-bold uppercase tracking-wider text-[#fff1ce] backdrop-blur">
              Watch AI Walkthrough Video • {fmt(totalSecs)}
            </span>
          </div>
        )}

        {/* Active Video HUD */}
        {started && (
          <>
            {/* Top chapter bar */}
            <div className="absolute left-5 right-5 top-4 flex items-center justify-start gap-2">
              <span
                className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-[11px] font-extrabold uppercase tracking-wider text-white shadow"
                style={{ backgroundColor: active.accent }}
              >
                <span className={`h-1.5 w-1.5 rounded-full bg-white ${playing ? 'animate-pulse' : ''}`} />
                {active.chapter}
              </span>
            </div>

            {/* Center/lower title & outro CTA */}
            <motion.div
              key={`txt-${active.id}`}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45 }}
              className={`absolute left-6 right-6 text-white sm:left-10 sm:right-10 ${
                active.isOutro ? 'bottom-28 sm:bottom-32' : 'bottom-24 sm:bottom-28'
              }`}
            >
              <p className="text-xs font-bold uppercase tracking-widest text-[#f9b932]">
                {active.title}
              </p>
              <h3 className="font-display-bold mt-1 text-xl uppercase leading-tight drop-shadow sm:text-3xl md:text-4xl">
                {active.headline}
              </h3>

              {active.isOutro && (
                <div className="mt-4 flex flex-wrap gap-3">
                  <Link to={ctaTo} className="btn-orange !py-2.5 !px-5 text-xs">
                    Get Started Free <ArrowRight className="h-4 w-4" />
                  </Link>
                  <button
                    type="button"
                    onClick={replay}
                    className="inline-flex items-center gap-1.5 rounded-full border border-white/30 bg-white/10 px-4 py-2 text-xs font-bold text-white backdrop-blur hover:bg-white/20"
                  >
                    <RotateCcw className="h-3.5 w-3.5" /> Replay Video
                  </button>
                </div>
              )}
            </motion.div>

            {/* Synced caption strip */}
            {showCaptions && (
              <div className="pointer-events-none absolute bottom-14 left-6 right-6 flex justify-center sm:bottom-16">
                <p className="max-w-3xl rounded-xl bg-black/70 px-4 py-1.5 text-center text-[11px] font-medium text-slate-100 backdrop-blur sm:text-xs">
                  {active.narration}
                </p>
              </div>
            )}

            {/* Bottom cinema control bar */}
            <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/95 to-black/40 px-4 pb-3 pt-3 sm:px-6">
              {/* Segmented clickable scrubber */}
              <div className="mb-2.5 flex gap-1.5">
                {scenes.map((s, idx) => {
                  const pct = idx < sceneIdx ? 100 : idx === sceneIdx ? sceneProgress * 100 : 0;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => goScene(idx)}
                      className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/25 transition hover:h-2"
                      aria-label={`Jump to ${s.title}`}
                    >
                      <div
                        className="h-full rounded-full bg-[#3aa17e]"
                        style={{ width: `${pct}%` }}
                      />
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center justify-between gap-3 text-white">
                <div className="flex items-center gap-2 sm:gap-3">
                  <button
                    type="button"
                    onClick={() => goScene(sceneIdx - 1)}
                    disabled={sceneIdx === 0}
                    className="rounded-lg p-1.5 text-slate-200 hover:bg-white/15 disabled:opacity-40"
                    aria-label="Previous scene"
                  >
                    <SkipBack className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={startOrToggle}
                    className="flex h-8 w-8 items-center justify-center rounded-full bg-[#f58a1f] text-white transition hover:bg-[#e07810]"
                    aria-label={playing ? 'Pause video' : 'Play video'}
                  >
                    {playing ? (
                      <Pause className="h-4 w-4" />
                    ) : ended ? (
                      <RotateCcw className="h-4 w-4" />
                    ) : (
                      <Play className="ml-0.5 h-4 w-4 fill-current" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => goScene(sceneIdx + 1)}
                    disabled={sceneIdx >= scenes.length - 1}
                    className="rounded-lg p-1.5 text-slate-200 hover:bg-white/15 disabled:opacity-40"
                    aria-label="Next scene"
                  >
                    <SkipForward className="h-4 w-4" />
                  </button>
                  <span className="ml-1 font-mono text-[11px] font-semibold text-slate-300">
                    {fmt(currentSecs)} / {fmt(totalSecs)}
                  </span>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setShowCaptions((c) => !c)}
                    className={`rounded-lg p-1.5 transition ${
                      showCaptions ? 'bg-white/20 text-[#f9b932]' : 'text-slate-300 hover:bg-white/15'
                    }`}
                    aria-label="Toggle captions"
                    title="Toggle subtitles"
                  >
                    <Subtitles className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (!muted) stopSpeech();
                      setMuted((m) => !m);
                    }}
                    className="rounded-lg p-1.5 text-slate-200 hover:bg-white/15"
                    aria-label={muted ? 'Unmute narration' : 'Mute narration'}
                    title={muted ? 'Unmute AI voiceover' : 'Mute AI voiceover'}
                  >
                    {muted ? <VolumeX className="h-4 w-4 text-rose-400" /> : <Volume2 className="h-4 w-4 text-[#5ee3b4]" />}
                  </button>
                  <button
                    type="button"
                    onClick={toggleFullscreen}
                    className="rounded-lg p-1.5 text-slate-200 hover:bg-white/15"
                    aria-label="Toggle fullscreen"
                    title="Fullscreen"
                  >
                    {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
                  </button>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
