import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  Award,
  BadgeCheck,
  BookOpen,
  Bot,
  CheckCircle2,
  ClipboardCheck,
  GraduationCap,
  Grid,
  LayoutDashboard,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  ShieldCheck,
  SkipBack,
  SkipForward,
  Subtitles,
  TrendingUp,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

const SCENE_DURATION_MS = 9000;
const SPEECH_LANG = { en: 'en-US', hi: 'hi-IN', or: 'or-IN' };

/* ================= LIVE INTERACTIVE MOCK: TRAINEE ================= */
function TraineeLiveScene() {
  const nav = [
    { icon: LayoutDashboard, label: 'Dashboard', active: true },
    { icon: BookOpen, label: 'My Courses' },
    { icon: ClipboardCheck, label: 'Assessments' },
    { icon: Bot, label: 'AI Assistant & Voice' },
    { icon: Award, label: 'Certificates' },
  ];
  const courses = [
    { name: 'Applied AI Foundations', pct: 100, color: '#3aa17e' },
    { name: 'Data Analytics & Dashboards', pct: 100, color: '#3aa17e' },
    { name: 'Digital Leadership', pct: 100, color: '#4f46e5' },
  ];
  return (
    <div className="flex h-full w-full overflow-hidden rounded-xl bg-[#f6f7fb] text-slate-900 shadow-2xl">
      {/* Mini sidebar */}
      <aside className="hidden w-36 shrink-0 flex-col bg-[#1b1c19] p-3 text-slate-200 sm:flex md:w-44">
        <div className="mb-3 flex items-center gap-1.5">
          <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-[#3aa17e] text-[10px] font-black text-white">C</span>
          <span className="text-[11px] font-extrabold tracking-tight text-white">CAPACITY</span>
        </div>
        <span className="mb-2 inline-block w-fit rounded-full bg-[#3aa17e]/20 px-2 py-0.5 text-[9px] font-bold uppercase text-[#5ee3b4]">
          Trainee
        </span>
        <div className="space-y-1">
          {nav.map((n) => {
            const Icon = n.icon;
            return (
              <div
                key={n.label}
                className={`flex items-center gap-2 rounded-lg px-2 py-1.5 text-[10px] font-semibold ${
                  n.active ? 'bg-[#f58a1f] text-white' : 'text-slate-300'
                }`}
              >
                <Icon className="h-3 w-3 shrink-0" />
                <span className="truncate">{n.label}</span>
              </div>
            );
          })}
        </div>
        <div className="mt-auto rounded-lg bg-white/5 p-2 text-[9px]">
          <p className="font-bold text-white">Aarav Mehta</p>
          <p className="truncate text-slate-400">aarav.mehta@learner.io</p>
        </div>
      </aside>

      {/* Main dashboard content */}
      <div className="flex-1 overflow-hidden p-3 sm:p-4">
        <div className="mb-2.5 flex items-center justify-between rounded-xl bg-[#1d1e1b] px-3 py-2 text-white">
          <div>
            <p className="text-[9px] font-bold uppercase tracking-wider text-[#5ee3b4]">Trainee Hub</p>
            <p className="text-xs font-extrabold sm:text-sm">Welcome back, Aarav!</p>
          </div>
          <span className="rounded-full bg-[#3aa17e]/25 px-2 py-0.5 text-[9px] font-bold text-[#5ee3b4]">
            Live Demo
          </span>
        </div>

        {/* KPI cards */}
        <div className="mb-2.5 grid grid-cols-4 gap-2">
          {[
            { label: 'Enrolled', val: '3', c: 'text-indigo-600' },
            { label: 'Completed', val: '2', c: 'text-emerald-600' },
            { label: 'Avg Score', val: '95%', c: 'text-sky-600' },
            { label: 'Certs', val: '2', c: 'text-amber-600' },
          ].map((k, i) => (
            <motion.div
              key={k.label}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.15 * i }}
              className="rounded-lg border border-slate-200 bg-white p-2 text-center shadow-sm"
            >
              <p className="text-[8px] font-bold uppercase text-slate-400 sm:text-[9px]">{k.label}</p>
              <p className={`text-sm font-black sm:text-lg ${k.c}`}>{k.val}</p>
            </motion.div>
          ))}
        </div>

        {/* Lower split: Progress bars + Live AI Tutor chat */}
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <div className="rounded-xl border border-slate-200 bg-white p-2.5 shadow-sm">
            <p className="mb-2 text-[10px] font-bold text-slate-800">Course Completion</p>
            <div className="space-y-2">
              {courses.map((c, idx) => (
                <div key={c.name}>
                  <div className="mb-0.5 flex justify-between text-[9px] font-semibold">
                    <span className="truncate text-slate-700">{c.name}</span>
                    <span className="text-emerald-600">{c.pct}%</span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${c.pct}%` }}
                      transition={{ duration: 1.1, delay: 0.35 + idx * 0.25 }}
                      className="h-full rounded-full"
                      style={{ backgroundColor: c.color }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="hidden flex-col justify-between rounded-xl border border-slate-200 bg-white p-2.5 shadow-sm sm:flex">
            <p className="mb-1.5 flex items-center gap-1 text-[10px] font-bold text-slate-800">
              <Bot className="h-3 w-3 text-indigo-600" /> AI Assistant & Voice
            </p>
            <div className="space-y-1.5 text-[9px]">
              <motion.div
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 1.0 }}
                className="ml-auto w-fit rounded-lg bg-indigo-600 px-2 py-1 font-semibold text-white"
              >
                Quiz me on ML basics!
              </motion.div>
              <motion.div
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 1.9 }}
                className="rounded-lg bg-slate-100 px-2 py-1 text-slate-700"
              >
                <strong>Q1:</strong> Best metric for imbalanced data? → <strong>F1-Score</strong>
              </motion.div>
            </div>
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 2.8 }}
              className="mt-1.5 flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-1 text-[9px] font-bold text-emerald-700"
            >
              <CheckCircle2 className="h-3 w-3" /> Passed AI Assessment: 95% (19/20)
            </motion.div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ================= LIVE INTERACTIVE MOCK: TRAINER ================= */
function TrainerLiveScene() {
  const nav = [
    { icon: LayoutDashboard, label: 'Dashboard' },
    { icon: BookOpen, label: 'My Courses' },
    { icon: Users, label: 'Trainee Mgmt', active: true },
    { icon: BadgeCheck, label: 'Skill Verification' },
    { icon: ClipboardCheck, label: 'Assessments' },
  ];
  const trainees = [
    { name: 'Aarav Mehta', course: 'Applied AI', pct: 100, score: '95%', status: 'Completed' },
    { name: 'Siddharth Joshi', course: 'Applied AI', pct: 90, score: '85%', status: 'Active' },
    { name: 'Diya Patel', course: 'MERN Stack', pct: 100, score: '90%', status: 'Completed' },
  ];
  return (
    <div className="flex h-full w-full overflow-hidden rounded-xl bg-[#f6f7fb] text-slate-900 shadow-2xl">
      <aside className="hidden w-36 shrink-0 flex-col bg-[#1b1c19] p-3 text-slate-200 sm:flex md:w-44">
        <div className="mb-3 flex items-center gap-1.5">
          <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-[#f58a1f] text-[10px] font-black text-white">C</span>
          <span className="text-[11px] font-extrabold tracking-tight text-white">CAPACITY</span>
        </div>
        <span className="mb-2 inline-block w-fit rounded-full bg-[#f58a1f]/25 px-2 py-0.5 text-[9px] font-bold uppercase text-[#f9b932]">
          Trainer
        </span>
        <div className="space-y-1">
          {nav.map((n) => {
            const Icon = n.icon;
            return (
              <div
                key={n.label}
                className={`flex items-center gap-2 rounded-lg px-2 py-1.5 text-[10px] font-semibold ${
                  n.active ? 'bg-[#f58a1f] text-white' : 'text-slate-300'
                }`}
              >
                <Icon className="h-3 w-3 shrink-0" />
                <span className="truncate">{n.label}</span>
              </div>
            );
          })}
        </div>
        <div className="mt-auto rounded-lg bg-white/5 p-2 text-[9px]">
          <p className="font-bold text-white">Dr. Ananya Sharma</p>
          <p className="truncate text-slate-400">Lead AI Trainer</p>
        </div>
      </aside>

      <div className="flex-1 overflow-hidden p-3 sm:p-4">
        <div className="mb-2.5 flex items-center justify-between rounded-xl bg-[#1d1e1b] px-3 py-2 text-white">
          <div>
            <p className="text-[9px] font-bold uppercase tracking-wider text-[#f9b932]">Trainer Studio</p>
            <p className="text-xs font-extrabold sm:text-sm">Cohort Performance & Verification</p>
          </div>
          <span className="rounded-full bg-[#f58a1f]/25 px-2 py-0.5 text-[9px] font-bold text-[#f9b932]">
            Live Data
          </span>
        </div>

        {/* Live table */}
        <div className="mb-2.5 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="grid grid-cols-5 bg-slate-50 px-3 py-1.5 text-[9px] font-bold uppercase text-slate-500">
            <span className="col-span-2">Trainee</span>
            <span>Course</span>
            <span>Score</span>
            <span>Status</span>
          </div>
          <div className="divide-y divide-slate-100">
            {trainees.map((t, i) => (
              <motion.div
                key={t.name}
                initial={{ opacity: 0, x: -12 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.35 + i * 0.3 }}
                className="grid grid-cols-5 items-center px-3 py-2 text-[10px]"
              >
                <span className="col-span-2 truncate font-bold text-slate-900">{t.name}</span>
                <span className="truncate text-slate-600">{t.course}</span>
                <span className="font-extrabold text-indigo-700">{t.score}</span>
                <span
                  className={`w-fit rounded-full px-2 py-0.5 text-[8px] font-bold ${
                    t.status === 'Completed'
                      ? 'bg-emerald-100 text-emerald-700'
                      : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {t.status}
                </span>
              </motion.div>
            ))}
          </div>
        </div>

        {/* Animated Skill Verification Approval */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1.5 }}
          className="flex items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 px-3 py-2.5"
        >
          <div className="flex items-center gap-2">
            <BadgeCheck className="h-5 w-5 shrink-0 text-emerald-600" />
            <div>
              <p className="text-[10px] font-bold text-slate-900">Skill Verification Approved</p>
              <p className="text-[9px] text-slate-600">Aarav Mehta • Python & Machine Learning (Project Verified)</p>
            </div>
          </div>
          <motion.span
            initial={{ scale: 0.6 }}
            animate={{ scale: 1 }}
            transition={{ delay: 2.1, type: 'spring' }}
            className="shrink-0 rounded-full bg-emerald-600 px-2.5 py-0.5 text-[9px] font-bold text-white"
          >
            Verified ✓
          </motion.span>
        </motion.div>
      </div>
    </div>
  );
}

/* ================= LIVE INTERACTIVE MOCK: ADMIN ================= */
function AdminLiveScene({ stats }) {
  const nav = [
    { icon: LayoutDashboard, label: 'Dashboard', active: true },
    { icon: Grid, label: 'Skills Heatmap' },
    { icon: TrendingUp, label: 'Training ROI' },
    { icon: Users, label: 'User Mgmt' },
    { icon: ShieldCheck, label: 'Credentials' },
  ];
  const heatmap = [
    'bg-emerald-500', 'bg-emerald-400', 'bg-amber-400', 'bg-emerald-500', 'bg-rose-400',
    'bg-emerald-400', 'bg-amber-400', 'bg-emerald-500', 'bg-amber-300', 'bg-emerald-500',
    'bg-amber-400', 'bg-emerald-500', 'bg-rose-400', 'bg-emerald-400', 'bg-emerald-500',
  ];
  return (
    <div className="flex h-full w-full overflow-hidden rounded-xl bg-[#f6f7fb] text-slate-900 shadow-2xl">
      <aside className="hidden w-36 shrink-0 flex-col bg-[#1b1c19] p-3 text-slate-200 sm:flex md:w-44">
        <div className="mb-3 flex items-center gap-1.5">
          <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-indigo-600 text-[10px] font-black text-white">C</span>
          <span className="text-[11px] font-extrabold tracking-tight text-white">CAPACITY</span>
        </div>
        <span className="mb-2 inline-block w-fit rounded-full bg-indigo-500/25 px-2 py-0.5 text-[9px] font-bold uppercase text-indigo-300">
          Admin
        </span>
        <div className="space-y-1">
          {nav.map((n) => {
            const Icon = n.icon;
            return (
              <div
                key={n.label}
                className={`flex items-center gap-2 rounded-lg px-2 py-1.5 text-[10px] font-semibold ${
                  n.active ? 'bg-[#f58a1f] text-white' : 'text-slate-300'
                }`}
              >
                <Icon className="h-3 w-3 shrink-0" />
                <span className="truncate">{n.label}</span>
              </div>
            );
          })}
        </div>
        <div className="mt-auto rounded-lg bg-white/5 p-2 text-[9px]">
          <p className="font-bold text-white">Platform Admin</p>
          <p className="truncate text-slate-400">Full Governance</p>
        </div>
      </aside>

      <div className="flex-1 overflow-hidden p-3 sm:p-4">
        <div className="mb-2.5 flex items-center justify-between rounded-xl bg-[#1d1e1b] px-3 py-2 text-white">
          <div>
            <p className="text-[9px] font-bold uppercase tracking-wider text-indigo-300">Admin Command</p>
            <p className="text-xs font-extrabold sm:text-sm">Live Organizational Overview</p>
          </div>
          <span className="rounded-full bg-emerald-500/25 px-2 py-0.5 text-[9px] font-bold text-[#5ee3b4]">
            Supabase Live
          </span>
        </div>

        {/* Live Supabase KPIs */}
        <div className="mb-2.5 grid grid-cols-4 gap-2">
          {[
            { label: 'Trainees', val: stats.totalTrainees ?? 10, c: 'text-sky-600' },
            { label: 'Trainers', val: stats.totalTrainers ?? 5, c: 'text-indigo-600' },
            { label: 'Courses', val: stats.availableCourses ?? 8, c: 'text-emerald-600' },
            { label: 'Certs', val: stats.certificationsIssued ?? 6, c: 'text-amber-600' },
          ].map((k, i) => (
            <motion.div
              key={k.label}
              initial={{ opacity: 0, scale: 0.88 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.15 * i }}
              className="rounded-lg border border-slate-200 bg-white p-2 text-center shadow-sm"
            >
              <p className="text-[8px] font-bold uppercase text-slate-400 sm:text-[9px]">{k.label}</p>
              <p className={`text-sm font-black sm:text-lg ${k.c}`}>{k.val}</p>
            </motion.div>
          ))}
        </div>

        {/* Skills Heatmap + User Approval */}
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <div className="rounded-xl border border-slate-200 bg-white p-2.5 shadow-sm">
            <p className="mb-1.5 text-[10px] font-bold text-slate-800">Org Skills Heatmap</p>
            <div className="grid grid-cols-5 gap-1">
              {heatmap.map((cls, idx) => (
                <motion.div
                  key={idx}
                  initial={{ opacity: 0, scale: 0.5 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.06 * idx }}
                  className={`h-5 rounded ${cls}`}
                />
              ))}
            </div>
            <div className="mt-1.5 flex items-center gap-2 text-[8px] font-semibold text-slate-500">
              <span className="flex items-center gap-1"><i className="h-2 w-2 rounded bg-emerald-500" />Strong</span>
              <span className="flex items-center gap-1"><i className="h-2 w-2 rounded bg-amber-400" />Moderate</span>
              <span className="flex items-center gap-1"><i className="h-2 w-2 rounded bg-rose-400" />Gap</span>
            </div>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 1.1 }}
            className="hidden flex-col justify-between rounded-xl border border-slate-200 bg-white p-2.5 shadow-sm sm:flex"
          >
            <p className="text-[10px] font-bold text-slate-800">Pending Approval Queue</p>
            <div className="flex items-center justify-between rounded-lg bg-slate-50 px-2.5 py-1.5 text-[9px]">
              <div>
                <p className="font-bold text-slate-900">Karan Malhotra</p>
                <p className="text-slate-500">Trainee • Registered</p>
              </div>
              <motion.span
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 2.0 }}
                className="rounded-md bg-emerald-600 px-2 py-0.5 font-bold text-white"
              >
                Approve ✓
              </motion.span>
            </div>
            <p className="text-[9px] font-semibold text-emerald-700">
              ● All 72 Postgres tables protected with RLS
            </p>
          </motion.div>
        </div>
      </div>
    </div>
  );
}

export default function PlatformVideoPlayer({ stats = {}, ctaTo = '/login' }) {
  const { language } = useLanguage();
  const containerRef = useRef(null);
  const timerRef = useRef(null);
  const tickRef = useRef(null);

  const [playing, setPlaying] = useState(true);
  const [sceneIdx, setSceneIdx] = useState(0);
  const [sceneProgress, setSceneProgress] = useState(0);
  const [muted, setMuted] = useState(true); // Start muted cleanly so browsers allow autoplay without nagging
  const [showCaptions, setShowCaptions] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const scenes = useMemo(() => {
    const t = stats.totalTrainees ?? 10;
    const tr = stats.totalTrainers ?? 5;
    const c = stats.availableCourses ?? 8;
    const certs = stats.certificationsIssued ?? 6;
    return [
      {
        id: 'trainee',
        label: 'Trainee Example',
        role: 'Aarav Mehta',
        icon: BookOpen,
        accent: '#3aa17e',
        narration:
          'Example 1 — Trainee Workspace: Aarav Mehta enrolls in courses, tracks completion bars live, chats with the AI Assistant and Voice Tutor, and scores 95% on server-graded assessments.',
      },
      {
        id: 'trainer',
        label: 'Trainer Example',
        role: 'Dr. Ananya Sharma',
        icon: GraduationCap,
        accent: '#f58a1f',
        narration:
          'Example 2 — Trainer Studio: Dr. Ananya Sharma monitors cohort scores in real time inside Trainee Management and approves verified Python and Machine Learning skills.',
      },
      {
        id: 'admin',
        label: 'Admin Example',
        role: 'Platform Administrator',
        icon: ShieldCheck,
        accent: '#6366f1',
        narration: `Example 3 — Admin Command Center: View live Supabase metrics across ${t} trainees, ${tr} trainers, ${c} courses, and ${certs} certificates, plus organizational skills heatmaps and user approvals.`,
      },
    ];
  }, [stats.totalTrainees, stats.totalTrainers, stats.availableCourses, stats.certificationsIssued]);

  const active = scenes[sceneIdx];

  const stopSpeech = () => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  };

  const speakText = (text) => {
    if (muted || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = SPEECH_LANG[language] || 'en-US';
    u.rate = 0.98;
    window.speechSynthesis.speak(u);
  };

  useEffect(() => {
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFs);
    return () => {
      document.removeEventListener('fullscreenchange', onFs);
      clearTimeout(timerRef.current);
      clearInterval(tickRef.current);
      stopSpeech();
    };
  }, []);

  useEffect(() => {
    clearTimeout(timerRef.current);
    clearInterval(tickRef.current);
    if (!playing) {
      stopSpeech();
      return;
    }

    setSceneProgress(0);
    speakText(scenes[sceneIdx].narration);

    const startTime = Date.now();
    tickRef.current = setInterval(() => {
      setSceneProgress(Math.min(1, (Date.now() - startTime) / SCENE_DURATION_MS));
    }, 80);

    timerRef.current = setTimeout(() => {
      setSceneIdx((i) => (i + 1) % scenes.length);
    }, SCENE_DURATION_MS);

    return () => {
      clearTimeout(timerRef.current);
      clearInterval(tickRef.current);
    };
  }, [playing, sceneIdx, muted, language]);

  const selectRole = (idx) => {
    setSceneIdx(idx);
    setSceneProgress(0);
    setPlaying(true);
  };

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) await containerRef.current?.requestFullscreen?.();
      else await document.exitFullscreen?.();
    } catch (_) {}
  };

  return (
    <div
      ref={containerRef}
      className="mx-auto mb-16 max-w-5xl overflow-hidden rounded-[2rem] border-4 border-white/10 bg-[#141512] p-4 shadow-2xl sm:p-6"
    >
      {/* Top Role Switcher Tabs */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {scenes.map((s, idx) => {
            const Icon = s.icon;
            const isSel = idx === sceneIdx;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => selectRole(idx)}
                className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-extrabold uppercase tracking-wide transition ${
                  isSel
                    ? 'text-white shadow-md'
                    : 'border border-white/15 bg-white/5 text-slate-300 hover:bg-white/10'
                }`}
                style={isSel ? { backgroundColor: s.accent } : undefined}
              >
                <Icon className="h-3.5 w-3.5" /> {s.label}
              </button>
            );
          })}
        </div>
        <Link to={ctaTo} className="inline-flex items-center gap-1 text-xs font-bold text-[#fff1ce] hover:text-[#f58a1f]">
          Try Live Workspace <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {/* Live Animated Role Workspace Frame */}
      <div className="relative h-[300px] w-full overflow-hidden rounded-2xl bg-[#1b1c19] sm:h-[360px]">
        <AnimatePresence mode="wait">
          <motion.div
            key={active.id}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.4 }}
            className="h-full w-full p-2 sm:p-3"
          >
            {active.id === 'trainee' && <TraineeLiveScene />}
            {active.id === 'trainer' && <TrainerLiveScene />}
            {active.id === 'admin' && <AdminLiveScene stats={stats} />}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Caption strip */}
      {showCaptions && (
        <p className="mt-3 rounded-xl bg-white/5 px-4 py-2 text-center text-xs font-medium text-slate-200">
          {active.narration}
        </p>
      )}

      {/* Playback controls */}
      <div className="mt-3 flex flex-col gap-2">
        <div className="flex gap-1.5">
          {scenes.map((s, idx) => {
            const pct = idx < sceneIdx ? 100 : idx === sceneIdx ? sceneProgress * 100 : 0;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => selectRole(idx)}
                className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/20 transition hover:h-2"
                aria-label={`View ${s.label}`}
              >
                <div
                  className="h-full rounded-full"
                  style={{ width: `${pct}%`, backgroundColor: s.accent }}
                />
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-between text-white">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => selectRole((sceneIdx - 1 + scenes.length) % scenes.length)}
              className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10"
              aria-label="Previous role"
            >
              <SkipBack className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setPlaying((p) => !p)}
              className="flex h-8 w-8 items-center justify-center rounded-full bg-[#f58a1f] text-white transition hover:bg-[#e07810]"
              aria-label={playing ? 'Pause walkthrough' : 'Play walkthrough'}
            >
              {playing ? <Pause className="h-4 w-4" /> : <Play className="ml-0.5 h-4 w-4 fill-current" />}
            </button>
            <button
              type="button"
              onClick={() => selectRole((sceneIdx + 1) % scenes.length)}
              className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10"
              aria-label="Next role"
            >
              <SkipForward className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => selectRole(0)}
              className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10"
              aria-label="Restart"
              title="Restart walkthrough"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
            <span className="ml-1 text-[11px] font-semibold text-slate-400">
              {sceneIdx + 1} / {scenes.length} • {active.role}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setShowCaptions((c) => !c)}
              className={`rounded-lg p-1.5 ${showCaptions ? 'bg-white/15 text-[#f9b932]' : 'text-slate-400 hover:bg-white/10'}`}
              title="Toggle description"
            >
              <Subtitles className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                if (!muted) stopSpeech();
                setMuted((m) => !m);
              }}
              className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10"
              title={muted ? 'Turn on AI voiceover' : 'Mute voiceover'}
            >
              {muted ? <VolumeX className="h-4 w-4 text-slate-400" /> : <Volume2 className="h-4 w-4 text-[#5ee3b4]" />}
            </button>
            <button
              type="button"
              onClick={toggleFullscreen}
              className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10"
              title="Fullscreen"
            >
              {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
