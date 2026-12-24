import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  Bell,
  BookOpen,
  CheckCircle2,
  Clock,
  FileText,
  GraduationCap,
  Layers,
  Mail,
  MapPin,
  Menu,
  Phone,
  Play,
  ShieldCheck,
  Sparkles,
  Users,
  Video,
  X,
} from 'lucide-react';
import api, { resolveMediaUrl } from '../services/api';
import { useAuth } from '../context/AuthContext';
import {
  BookMotif,
  BrandLogo,
  BulbMotif,
  FeatureIllustration,
  PencilMotif,
  WaveDivider,
} from '../components/BrandElements';
import { Avatar, Badge, Modal } from '../components/UIPrimitives';

import heroLearner1 from '../assets/hero-learner-1.jpg';
import heroLearner2 from '../assets/hero-learner-2.jpg';
import heroLearner3 from '../assets/hero-learner-3.jpg';
import virtualClassroom from '../assets/virtual-classroom.jpg';

const SHOWCASE_TABS = [
  {
    id: 'online',
    label: 'ONLINE CLASS',
    heading: 'STUDY VIRTUALLY, ANYTIME YOU WANT',
    body: 'Our unified learning workspace connects trainees to recorded video lectures, downloadable PDFs, PPT decks, and guided study tracks from desktop, tablet, or mobile.',
    bullets: [
      'Centralized resource library with view & download tracking',
      'Subject-wise MCQ assessments with countdown timer & auto-save',
      'Automatic progress updates and verified PDF certificates',
    ],
    accent: '#4f8fc9',
  },
  {
    id: 'competency',
    label: 'COMPETENCY MATCH',
    heading: 'DATA-DRIVEN TRAINER MATCHING',
    body: 'Identify the best trainer for every subject using our transparent weighted algorithm built directly from real trainer profiles—never random guesses.',
    bullets: [
      'Skills match (40%) & academic qualifications (25%)',
      'Professional experience (20%) & certifications (15%)',
      'Clear explanations listing matched and missing skills',
    ],
    accent: '#3aa17e',
  },
  {
    id: 'progress',
    label: 'PROGRESS MONITOR',
    heading: 'REAL-TIME ANALYTICS & INSIGHTS',
    body: 'Give learners, trainers, and administrators live clarity on course completion trends, assessment pass rates, strengths, and organizational capacity growth.',
    bullets: [
      'Interactive Recharts dashboards across all three roles',
      'Strengths, weaknesses, and subject-wise score breakdowns',
      'Automated notifications for deadlines and achievements',
    ],
    accent: '#f58a1f',
  },
];

export default function HomePage() {
  const { user, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [mobileMenu, setMobileMenu] = useState(false);
  const [activeTab, setActiveTab] = useState('online');
  const [homeData, setHomeData] = useState({
    stats: {
      totalTrainees: 0,
      totalTrainers: 0,
      availableCourses: 0,
      certificationsIssued: 0,
    },
    featuredCourses: [],
    announcements: [],
    achievements: [],
    recentResources: [],
    trainers: [],
  });
  const [loading, setLoading] = useState(true);
  const [legalModal, setLegalModal] = useState(null);
  const [verifyId, setVerifyId] = useState('');
  const [verifyResult, setVerifyResult] = useState(null);
  const [verifyError, setVerifyError] = useState('');

  useEffect(() => {
    const load = async () => {
      try {
        const { data } = await api.get('/public/home');
        setHomeData({
          stats: data.stats || {},
          featuredCourses: data.featuredCourses || [],
          announcements: data.announcements || [],
          achievements: data.achievements || [],
          recentResources: data.recentResources || [],
          trainers: data.trainers || [],
        });
      } catch (_) {
        // Keep clean empty defaults when API isn't started yet
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const currentTab = SHOWCASE_TABS.find((t) => t.id === activeTab) || SHOWCASE_TABS[0];

  const handleEnrollClick = (courseId) => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    if (user.role === 'trainee') {
      navigate(`/trainee/courses/${courseId}`);
    } else {
      navigate(`/${user.role}`);
    }
  };

  const handleVerifyCert = async (e) => {
    e.preventDefault();
    setVerifyError('');
    setVerifyResult(null);
    if (!verifyId.trim()) return;
    try {
      const { data } = await api.get(`/public/certificates/verify/${encodeURIComponent(verifyId.trim())}`);
      setVerifyResult(data.certificate);
    } catch (err) {
      setVerifyError(err?.response?.data?.message || 'Certificate ID not found.');
    }
  };

  const courseThumbGradients = [
    'from-[#1d1e1b] via-[#2b312d] to-[#3aa17e]',
    'from-[#232d5e] via-[#3730a3] to-[#4f8fc9]',
    'from-[#2d2318] via-[#8c4a14] to-[#f58a1f]',
    'from-[#1b2e35] via-[#22577a] to-[#3aa17e]',
  ];

  const navLinks = [
    { label: 'Home', href: '#home' },
    { label: 'About', href: '#about' },
    { label: 'Courses', href: '#courses' },
    { label: 'Trainers', href: '#trainers' },
    { label: 'Achievements', href: '#achievements' },
    { label: 'Contact', href: '#contact' },
  ];

  return (
    <div className="min-h-screen bg-[#fff1ce] text-[#1d1e1b]">
      {/* ================= A. NAVIGATION BAR (DARK GRID) ================= */}
      <header id="home" className="bg-chalk-grid sticky top-0 z-40 border-b border-white/10">
        <div className="mx-auto flex h-18 max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
          <a href="#home" className="shrink-0">
            <BrandLogo light />
          </a>

          <nav className="hidden items-center gap-6 lg:flex" aria-label="Primary navigation">
            {navLinks.map((link) => (
              <a
                key={link.label}
                href={link.href}
                className="text-sm font-semibold text-slate-200 transition hover:text-[#5ee3b4]"
              >
                {link.label}
              </a>
            ))}
          </nav>

          <div className="hidden items-center gap-2.5 lg:flex">
            {isAuthenticated ? (
              <Link to={`/${user.role}`} className="btn-orange !py-2.5 !px-5">
                Go to Dashboard <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="rounded-full px-4 py-2 text-sm font-semibold text-white transition hover:bg-white/10"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  className="rounded-full bg-[#3aa17e] px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#2a7f62]"
                >
                  Register
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileMenu((v) => !v)}
            className="rounded-xl border border-white/15 p-2 text-white lg:hidden"
            aria-label="Toggle navigation menu"
          >
            {mobileMenu ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {/* Mobile menu */}
        {mobileMenu && (
          <div className="border-t border-white/10 bg-[#1b1c19] px-4 py-4 lg:hidden">
            <div className="flex flex-col gap-2">
              {navLinks.map((link) => (
                <a
                  key={link.label}
                  href={link.href}
                  onClick={() => setMobileMenu(false)}
                  className="rounded-lg px-3 py-2 text-sm font-semibold text-slate-200 hover:bg-white/10"
                >
                  {link.label}
                </a>
              ))}
              <div className="mt-2 flex gap-2 border-t border-white/10 pt-3">
                {isAuthenticated ? (
                  <Link to={`/${user.role}`} className="btn-orange w-full !py-2.5">
                    Dashboard
                  </Link>
                ) : (
                  <>
                    <Link
                      to="/login"
                      className="flex-1 rounded-full border border-white/25 py-2.5 text-center text-sm font-semibold text-white"
                    >
                      Login
                    </Link>
                    <Link
                      to="/register"
                      className="flex-1 rounded-full bg-[#3aa17e] py-2.5 text-center text-sm font-bold text-white"
                    >
                      Register
                    </Link>
                  </>
                )}
              </div>
            </div>
          </div>
        )}
      </header>

      {/* ================= B. HERO SECTION (REFERENCE CHALKBOARD GRID + TILTED CARDS) ================= */}
      <section className="bg-chalk-grid relative overflow-hidden pt-10 pb-20 sm:pt-14 sm:pb-24">
        <div className="relative mx-auto max-w-6xl px-4 text-center sm:px-6 lg:px-8">
          {/* Playful floating educational motifs matching reference */}
          <PencilMotif className="pointer-events-none absolute -top-2 left-4 hidden w-24 -rotate-[22deg] drop-shadow-xl sm:block md:left-14 md:w-32" />
          <BookMotif className="pointer-events-none absolute -top-3 right-4 hidden w-16 rotate-[16deg] drop-shadow-xl sm:block md:right-14 md:w-20" />
          <BulbMotif className="pointer-events-none absolute top-28 right-2 hidden w-14 rotate-[12deg] drop-shadow-xl md:right-10 md:block md:w-20" />

          {/* Floating number 1 badge */}
          <div
            aria-hidden="true"
            className="font-display-bold pointer-events-none absolute left-4 top-28 hidden -rotate-12 select-none text-7xl text-[#3aa17e] drop-shadow-[0_6px_0_#1f5c47] md:left-12 md:block md:text-8xl"
          >
            1
          </div>

          <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-1.5 text-xs font-bold uppercase tracking-widest text-[#f9b932]">
            <Sparkles className="h-3.5 w-3.5" /> AI-Powered Capacity Building Platform
          </span>

          <h1 className="font-display-bold mx-auto mt-5 max-w-4xl text-4xl uppercase leading-[1.03] text-white sm:text-6xl lg:text-[68px]">
            Empowering Skills.
            <br />
            <span className="text-[#fff1ce]">Transforming Careers.</span>
          </h1>

          <p className="mx-auto mt-5 max-w-2xl text-base font-medium leading-relaxed text-slate-300 sm:text-lg">
            A unified digital platform for learning, training, skill development, and organizational capacity building.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5">
            <a href="#courses" className="btn-orange">
              Explore Courses <ArrowRight className="h-4 w-4" />
            </a>
            <Link
              to="/register"
              className="inline-flex items-center justify-center gap-2 rounded-full border-2 border-[#fff1ce]/40 bg-transparent px-6 py-3 text-sm font-bold text-[#fff1ce] transition hover:border-[#fff1ce] hover:bg-white/10"
            >
              Get Started Free
            </Link>
          </div>

          {/* Three overlapping tilted learner cards (signature reference motif!) */}
          <div className="relative mx-auto mt-14 flex max-w-3xl items-end justify-center px-2">
            {/* Left sky-blue tilted card */}
            <div className="relative z-10 -mr-5 w-36 -rotate-6 overflow-hidden rounded-3xl border-4 border-[#1d1e1b] bg-[#5293c4] shadow-2xl transition duration-300 hover:z-30 hover:rotate-0 hover:scale-105 sm:-mr-6 sm:w-52 md:w-60">
              <img
                src={heroLearner1}
                alt="Trainee with notebooks"
                className="aspect-[3/4] w-full object-cover object-top"
              />
            </div>
            {/* Center orange featured card */}
            <div className="relative z-20 w-44 overflow-hidden rounded-3xl border-4 border-[#1d1e1b] bg-[#f58a1f] shadow-2xl transition duration-300 hover:z-30 hover:scale-105 sm:w-60 md:w-64">
              <img
                src={heroLearner2}
                alt="Focused learner ready for training"
                className="aspect-[3/4] w-full object-cover object-top"
              />
            </div>
            {/* Right emerald sage tilted card */}
            <div className="relative z-10 -ml-5 w-36 rotate-6 overflow-hidden rounded-3xl border-4 border-[#1d1e1b] bg-[#3aa17e] shadow-2xl transition duration-300 hover:z-30 hover:rotate-0 hover:scale-105 sm:-ml-6 sm:w-52 md:w-60">
              <img
                src={heroLearner3}
                alt="Creative learner holding folder"
                className="aspect-[3/4] w-full object-cover object-top"
              />
            </div>
          </div>
        </div>
      </section>

      <WaveDivider topColor="#1d1e1b" bottomColor="#fff1ce" />

      {/* ================= C. STATS + DISCOVER PROGRAMS (WARM CREAM BAND) ================= */}
      <section className="bg-cream-grid py-14 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {/* Dynamic Platform Statistics from backend */}
          <div className="mb-16 grid grid-cols-2 gap-4 lg:grid-cols-4">
            {[
              { label: 'Total Trainees', value: homeData.stats.totalTrainees, icon: Users, color: 'bg-[#5293c4]' },
              { label: 'Registered Trainers', value: homeData.stats.totalTrainers, icon: GraduationCap, color: 'bg-[#f58a1f]' },
              { label: 'Available Courses', value: homeData.stats.availableCourses, icon: BookOpen, color: 'bg-[#3aa17e]' },
              { label: 'Certifications Issued', value: homeData.stats.certificationsIssued, icon: Award, color: 'bg-[#232d5e]' },
            ].map((s) => {
              const Icon = s.icon;
              return (
                <div
                  key={s.label}
                  className="flex items-center gap-4 rounded-2xl border-2 border-[#1d1e1b]/10 bg-[#fff8e7] p-5 shadow-soft transition hover:-translate-y-0.5 hover:shadow-card"
                >
                  <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${s.color} text-white`}>
                    <Icon className="h-6 w-6" />
                  </div>
                  <div>
                    <p className="font-display-bold text-2xl text-[#1d1e1b] sm:text-3xl">
                      {loading ? '—' : s.value}
                    </p>
                    <p className="text-xs font-bold uppercase tracking-wide text-stone-600">{s.label}</p>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Reference "DISCOVER PROGRAMS" 3 dark-grid feature cards */}
          <div className="mb-10 flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <h2 className="font-display-bold max-w-xl text-3xl uppercase leading-[1.08] text-[#1d1e1b] sm:text-4xl">
              Discover Smart Programs
              <br />
              To Boost Your Learning
            </h2>
            <p className="max-w-xs text-sm font-medium text-stone-700">
              Structured digital training experiences engineered to grow organizational skills faster and smarter.
            </p>
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            {[
              {
                kind: 'virtual',
                title: 'VIRTUAL LEARNING',
                desc: 'Join interactive online courses with recorded video lectures, slide decks, PDFs, and structured modules.',
              },
              {
                kind: 'goal',
                title: 'GOAL SUPPORT',
                desc: 'Connect trainees with the right expert mentors powered by weighted competency mapping and guided objectives.',
              },
              {
                kind: 'progress',
                title: 'PROGRESS CHECK',
                desc: 'Monitor assessment scores, deadlines, completion rates, and earned certifications with crystal-clear analytics.',
              },
            ].map((card) => (
              <div
                key={card.title}
                className="bg-chalk-grid-sm flex flex-col items-start rounded-3xl border border-white/10 p-7 text-left shadow-pop transition hover:-translate-y-1"
              >
                <div className="mb-6 flex w-full justify-center py-2">
                  <FeatureIllustration kind={card.kind} />
                </div>
                <h3 className="font-display-bold text-lg uppercase text-white">{card.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-300">{card.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <WaveDivider topColor="#fff1ce" bottomColor="#1d1e1b" flip />

      {/* ================= D. INTERACTIVE TABBED SHOWCASE (DARK GRID) ================= */}
      <section className="bg-chalk-grid py-16 sm:py-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="mb-10 flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <h2 className="font-display-bold max-w-lg text-3xl uppercase leading-[1.08] text-white sm:text-4xl">
              Easy To Use, Designed
              <br />
              For Your Growth
            </h2>
            <p className="max-w-xs text-sm text-slate-300">
              One cohesive workspace for Trainees, Trainers, and Administrators—built for real hackathon-scale demos and teams.
            </p>
          </div>

          {/* Pill Tab Bar matching reference */}
          <div className="mb-6 flex flex-wrap items-center justify-center gap-2.5">
            {SHOWCASE_TABS.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`rounded-full px-5 py-2.5 text-xs font-extrabold uppercase tracking-wider transition ${
                    active
                      ? 'bg-[#f58a1f] text-white shadow-md'
                      : 'border border-white/25 bg-white/5 text-slate-200 hover:bg-white/15'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Cream Showcase Card */}
          <div className="relative overflow-hidden rounded-3xl bg-[#fff1ce] p-8 shadow-2xl sm:p-12">
            <div className="grid items-center gap-8 md:grid-cols-2">
              <div>
                <span
                  className="inline-block rounded-full px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-white"
                  style={{ backgroundColor: currentTab.accent }}
                >
                  {currentTab.label}
                </span>
                <h3 className="font-display-bold mt-4 text-2xl uppercase leading-tight text-[#1d1e1b] sm:text-3xl">
                  {currentTab.heading}
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-stone-700 sm:text-base">
                  {currentTab.body}
                </p>
                <ul className="mt-5 space-y-2.5">
                  {currentTab.bullets.map((b) => (
                    <li key={b} className="flex items-start gap-2.5 text-sm font-semibold text-[#1d1e1b]">
                      <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#3aa17e]" />
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
                <div className="mt-6">
                  <Link to="/register" className="btn-orange">
                    Launch Your Workspace <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>

              {/* Clean illustrated device graphic */}
              <div className="relative flex items-center justify-center">
                <div className="relative w-full max-w-sm rounded-3xl border-2 border-[#1d1e1b]/10 bg-[#fff8e7] p-6 shadow-card">
                  <div className="mb-4 flex items-center justify-between">
                    <span className="h-3 w-3 rounded-full bg-rose-400" />
                    <span className="rounded-full bg-[#3aa17e]/15 px-3 py-0.5 text-[11px] font-bold text-[#2a7f62]">
                      LIVE PLATFORM
                    </span>
                  </div>
                  <div className="aspect-video w-full overflow-hidden rounded-2xl border-2 border-[#1d1e1b] bg-[#232d5e] p-4 text-white">
                    <div className="flex h-full flex-col justify-between">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold uppercase tracking-wider text-[#f9b932]">
                          {currentTab.label}
                        </span>
                        <Play className="h-6 w-6 fill-[#f58a1f] text-[#f58a1f]" />
                      </div>
                      <div>
                        <p className="font-display-bold text-lg uppercase leading-tight">
                          Capacity Connect Suite
                        </p>
                        <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-white/20">
                          <div className="h-full w-4/5 rounded-full bg-[#3aa17e]" />
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="mt-4 grid grid-cols-3 gap-2 text-center">
                    <div className="rounded-xl bg-[#f58a1f]/15 p-2">
                      <p className="font-display-bold text-base text-[#1d1e1b]">40%</p>
                      <p className="text-[10px] font-bold uppercase text-stone-600">Skills</p>
                    </div>
                    <div className="rounded-xl bg-[#3aa17e]/15 p-2">
                      <p className="font-display-bold text-base text-[#1d1e1b]">25%</p>
                      <p className="text-[10px] font-bold uppercase text-stone-600">Quals</p>
                    </div>
                    <div className="rounded-xl bg-[#4f8fc9]/15 p-2">
                      <p className="font-display-bold text-base text-[#1d1e1b]">35%</p>
                      <p className="text-[10px] font-bold uppercase text-stone-600">Exp+Cert</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <WaveDivider topColor="#1d1e1b" bottomColor="#fff1ce" />

      {/* ================= E. FEATURED COURSES (WARM CREAM) ================= */}
      <section id="courses" className="bg-cream-grid py-16 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <span className="text-xs font-extrabold uppercase tracking-widest text-[#2f9e73]">
                Curated Catalog
              </span>
              <h2 className="font-display-bold mt-1 text-3xl uppercase text-[#1d1e1b] sm:text-4xl">
                Featured Courses
              </h2>
            </div>
            <Link
              to={isAuthenticated ? `/${user.role}` : '/login'}
              className="inline-flex items-center gap-1.5 text-sm font-bold text-[#1d1e1b] underline decoration-[#f58a1f] decoration-2 underline-offset-4 hover:text-[#f58a1f]"
            >
              Browse full catalog <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {homeData.featuredCourses.length === 0 ? (
            <div className="rounded-3xl border-2 border-dashed border-[#1d1e1b]/20 bg-[#fff8e7] p-12 text-center">
              <BookOpen className="mx-auto h-10 w-10 text-[#3aa17e]" />
              <p className="mt-3 font-bold text-[#1d1e1b]">
                {loading ? 'Loading featured courses...' : 'Courses will appear here once the backend API is connected.'}
              </p>
            </div>
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {homeData.featuredCourses.map((course, idx) => (
                <article
                  key={course._id}
                  className="group flex flex-col overflow-hidden rounded-3xl border border-[#1d1e1b]/10 bg-white shadow-soft transition hover:-translate-y-1 hover:shadow-card"
                >
                  <div
                    className={`relative h-44 bg-gradient-to-br ${courseThumbGradients[idx % courseThumbGradients.length]} p-5 text-white`}
                  >
                    {course.thumbnailUrl && (
                      <img
                        src={resolveMediaUrl(course.thumbnailUrl)}
                        alt={course.title}
                        className="absolute inset-0 h-full w-full object-cover opacity-85"
                      />
                    )}
                    <div className="relative flex h-full flex-col justify-between">
                      <div className="flex items-center justify-between gap-2">
                        <span className="rounded-full bg-white/20 px-3 py-1 text-[11px] font-bold uppercase tracking-wide backdrop-blur">
                          {course.category}
                        </span>
                        <span className="rounded-full bg-[#f58a1f] px-3 py-1 text-[11px] font-bold">
                          {course.difficulty}
                        </span>
                      </div>
                      <h3 className="text-lg font-extrabold leading-snug drop-shadow">
                        {course.title}
                      </h3>
                    </div>
                  </div>
                  <div className="flex flex-1 flex-col p-5">
                    <p className="line-clamp-2 text-sm text-slate-600">{course.description}</p>
                    <div className="mt-4 flex flex-wrap items-center gap-3 text-xs font-semibold text-slate-500">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5 text-[#3aa17e]" /> {course.duration}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Users className="h-3.5 w-3.5 text-[#4f8fc9]" /> {course.enrollmentCount || 0} enrolled
                      </span>
                    </div>
                    <div className="mt-auto flex items-center justify-between border-t border-slate-100 pt-4">
                      <div className="flex items-center gap-2">
                        <Avatar name={course.trainer?.fullName || 'Trainer'} src={course.trainer?.avatarUrl} size="sm" />
                        <span className="text-xs font-bold text-slate-700">
                          {course.trainer?.fullName || 'Expert Trainer'}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleEnrollClick(course._id)}
                        className="rounded-full bg-[#1d1e1b] px-4 py-1.5 text-xs font-bold text-[#fff1ce] transition hover:bg-[#3aa17e] hover:text-white"
                      >
                        Enroll
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      <WaveDivider topColor="#fff1ce" bottomColor="#1d1e1b" flip />

      {/* ================= F. VIRTUAL CLASSROOM SHOWCASE + ANNOUNCEMENTS (DARK GRID) ================= */}
      <section className="bg-chalk-grid py-16 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {/* Generated Virtual Classroom photo card matching reference */}
          <div className="relative mx-auto mb-16 max-w-5xl overflow-hidden rounded-[2rem] border-4 border-white/10 shadow-2xl">
            <img
              src={virtualClassroom}
              alt="Learner engaging in virtual classroom training"
              className="aspect-[16/8] w-full object-cover"
            />
            <div className="absolute inset-0 flex items-center justify-center bg-black/25">
              <Link
                to={isAuthenticated ? `/${user.role}` : '/register'}
                className="flex h-20 w-20 items-center justify-center rounded-full bg-white/90 text-[#1d1e1b] shadow-2xl transition hover:scale-110 hover:bg-[#f58a1f] hover:text-white"
                aria-label="Start learning"
              >
                <Play className="ml-1 h-8 w-8 fill-current" />
              </Link>
            </div>
          </div>

          {/* Latest Announcements */}
          <div className="mb-8 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#f58a1f] text-white">
              <Bell className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display-bold text-2xl uppercase text-white sm:text-3xl">
                Latest Announcements
              </h2>
              <p className="text-xs text-slate-400">Admin-published updates, cohorts, and examination notices</p>
            </div>
          </div>

          <div className="grid gap-5 md:grid-cols-3">
            {homeData.announcements.length === 0 ? (
              <div className="col-span-full rounded-2xl border border-white/10 bg-white/5 p-8 text-center text-sm text-slate-300">
                No announcements published yet.
              </div>
            ) : (
              homeData.announcements.map((ann) => (
                <div
                  key={ann._id}
                  className="rounded-2xl border border-white/10 bg-[#262823] p-6 text-white shadow-soft transition hover:border-[#3aa17e]/60"
                >
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <span className="rounded-full bg-[#3aa17e]/20 px-3 py-0.5 text-[11px] font-bold uppercase text-[#5ee3b4]">
                      {ann.category.replace('_', ' ')}
                    </span>
                    <span className="text-xs text-slate-400">
                      {new Date(ann.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-[#fff1ce]">{ann.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-300">{ann.content}</p>
                </div>
              ))
            )}
          </div>
        </div>
      </section>

      <WaveDivider topColor="#1d1e1b" bottomColor="#fff1ce" />

      {/* ================= G. ACHIEVEMENTS, RECENT CONTENT, TRAINERS & ABOUT (WARM CREAM) ================= */}
      <section id="achievements" className="bg-cream-grid py-16 sm:py-24">
        <div className="mx-auto max-w-7xl space-y-20 px-4 sm:px-6 lg:px-8">
          {/* Achievements */}
          <div>
            <span className="text-xs font-extrabold uppercase tracking-widest text-[#f58a1f]">
              Success Stories
            </span>
            <h2 className="font-display-bold mt-1 text-3xl uppercase text-[#1d1e1b] sm:text-4xl">
              Trainee Achievements
            </h2>
            <div className="mt-8 grid gap-6 md:grid-cols-3">
              {homeData.achievements.length === 0 ? (
                <p className="col-span-full text-sm text-stone-600">Achievements will appear here once published.</p>
              ) : (
                homeData.achievements.map((ach) => (
                  <div key={ach._id} className="rounded-3xl border border-[#1d1e1b]/10 bg-white p-6 shadow-soft">
                    <div className="mb-3 flex items-center justify-between">
                      <Badge tone="orange">{ach.metricLabel || ach.category.replace('_', ' ')}</Badge>
                      <Award className="h-5 w-5 text-[#f58a1f]" />
                    </div>
                    <h3 className="text-base font-extrabold text-[#1d1e1b]">{ach.title}</h3>
                    <p className="mt-2 text-sm text-slate-600">{ach.description}</p>
                    <p className="mt-4 text-xs font-bold text-[#2a7f62]">— {ach.traineeName}</p>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Recently Added Learning Content */}
          <div>
            <span className="text-xs font-extrabold uppercase tracking-widest text-[#3c7cb8]">
              Fresh Uploads
            </span>
            <h2 className="font-display-bold mt-1 text-3xl uppercase text-[#1d1e1b] sm:text-4xl">
              Recently Added Content
            </h2>
            <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {homeData.recentResources.length === 0 ? (
                <p className="col-span-full text-sm text-stone-600">Learning materials will appear here soon.</p>
              ) : (
                homeData.recentResources.map((res) => (
                  <div
                    key={res._id}
                    className="flex items-start gap-4 rounded-2xl border border-[#1d1e1b]/10 bg-[#fff8e7] p-5 shadow-sm"
                  >
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#1d1e1b] text-[#fff1ce]">
                      {res.contentType === 'video' ? (
                        <Video className="h-5 w-5" />
                      ) : res.contentType === 'ppt' ? (
                        <Layers className="h-5 w-5" />
                      ) : (
                        <FileText className="h-5 w-5" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <Badge tone="sky" className="mb-1 uppercase">
                        {res.contentType.replace('_', ' ')}
                      </Badge>
                      <h3 className="truncate text-sm font-bold text-[#1d1e1b]">{res.title}</h3>
                      <p className="mt-0.5 truncate text-xs text-stone-600">
                        {res.course?.title || res.subject}
                      </p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Expert Trainers */}
          <div id="trainers">
            <span className="text-xs font-extrabold uppercase tracking-widest text-[#2f9e73]">
              Faculty Network
            </span>
            <h2 className="font-display-bold mt-1 text-3xl uppercase text-[#1d1e1b] sm:text-4xl">
              Meet Our Trainers
            </h2>
            <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {homeData.trainers.slice(0, 4).map((t) => (
                <div
                  key={t._id}
                  className="rounded-3xl border border-[#1d1e1b]/10 bg-white p-6 text-center shadow-soft transition hover:-translate-y-1 hover:shadow-card"
                >
                  <div className="flex justify-center">
                    <Avatar name={t.fullName} src={t.avatarUrl} size="lg" />
                  </div>
                  <h3 className="mt-4 text-base font-extrabold text-[#1d1e1b]">{t.fullName}</h3>
                  <p className="text-xs font-semibold text-[#3aa17e]">{t.designation}</p>
                  <p className="mt-2 line-clamp-2 text-xs text-slate-500">{t.bio}</p>
                  <div className="mt-3 flex flex-wrap justify-center gap-1.5">
                    {(t.areasOfExpertise || []).slice(0, 2).map((ex) => (
                      <Badge key={ex} tone="slate">
                        {ex}
                      </Badge>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* About Platform + Certificate Verification */}
          <div id="about" className="grid gap-8 lg:grid-cols-12">
            <div className="rounded-3xl border border-[#1d1e1b]/10 bg-white p-8 shadow-soft lg:col-span-7">
              <span className="text-xs font-extrabold uppercase tracking-widest text-indigo-600">
                About Capacity Connect
              </span>
              <h2 className="font-display-bold mt-2 text-2xl uppercase text-[#1d1e1b] sm:text-3xl">
                Built For Organizational Upskilling
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-slate-600 sm:text-base">
                Capacity Connect centralizes every stage of institutional learning—from trainee onboarding and trainer competency mapping to resource sharing, timed MCQ assessments, automated grading, feedback loops, and verifiable PDF certifications.
              </p>
              <div className="mt-6 grid gap-3 sm:grid-cols-2">
                {[
                  'Role-based Trainee, Trainer & Admin portals',
                  'Weighted trainer suitability scoring engine',
                  'Secure JWT auth + admin approval workflow',
                  'Downloadable PDF completion certificates',
                ].map((item) => (
                  <div key={item} className="flex items-center gap-2 text-sm font-semibold text-[#1d1e1b]">
                    <ShieldCheck className="h-5 w-5 shrink-0 text-[#3aa17e]" />
                    <span>{item}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-chalk-grid-sm rounded-3xl p-8 text-white shadow-pop lg:col-span-5">
              <Award className="h-8 w-8 text-[#f9b932]" />
              <h3 className="font-display-bold mt-3 text-xl uppercase text-white">
                Verify a Certificate
              </h3>
              <p className="mt-1.5 text-sm text-slate-300">
                Enter any Capacity Connect Certificate ID (try <code className="text-[#5ee3b4]">CC-2026-DEMO01</code>) to confirm authenticity live.
              </p>
              <form onSubmit={handleVerifyCert} className="mt-5 flex gap-2">
                <input
                  type="text"
                  value={verifyId}
                  onChange={(e) => setVerifyId(e.target.value)}
                  placeholder="CC-2026-XXXXXX"
                  className="flex-1 rounded-xl border border-white/20 bg-white/10 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-400 focus:border-[#3aa17e] focus:outline-none"
                />
                <button type="submit" className="btn-emerald shrink-0">
                  Verify
                </button>
              </form>
              {verifyError && <p className="mt-3 text-xs font-semibold text-rose-400">{verifyError}</p>}
              {verifyResult && (
                <div className="mt-4 rounded-2xl border border-[#3aa17e]/40 bg-[#3aa17e]/15 p-4 text-xs">
                  <p className="font-bold text-[#5ee3b4]">✓ Valid Certificate Verified</p>
                  <p className="mt-1 text-white">
                    <strong>{verifyResult.traineeName}</strong> — {verifyResult.courseTitle}
                  </p>
                  <p className="text-slate-300">
                    Grade: {verifyResult.grade} ({verifyResult.scorePercentage}%) • Issued{' '}
                    {new Date(verifyResult.issueDate).toLocaleDateString()}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      <WaveDivider topColor="#fff1ce" bottomColor="#1d1e1b" flip />

      {/* ================= H. FOOTER (REFERENCE BOLD DARK GRID) ================= */}
      <footer id="contact" className="bg-chalk-grid relative overflow-hidden pt-16 pb-10 text-slate-300">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="relative mb-14 text-center">
            <PencilMotif className="pointer-events-none mx-auto mb-4 w-24 -rotate-6 sm:w-28" />
            <h2 className="font-display-bold mx-auto max-w-4xl text-3xl uppercase leading-[1.05] text-white sm:text-5xl">
              Where Skills And Capacity
              <br />
              <span className="text-[#fff1ce]">Come Together.</span>
            </h2>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link to="/register" className="btn-orange">
                Create Free Account
              </Link>
              <Link
                to="/login"
                className="rounded-full border border-white/25 px-6 py-3 text-sm font-bold text-white hover:bg-white/10"
              >
                Sign In
              </Link>
            </div>
          </div>

          <div className="grid gap-8 border-t border-white/10 pt-10 md:grid-cols-4">
            <div>
              <BrandLogo light />
              <p className="mt-3 text-xs leading-relaxed text-slate-400">
                Centralized AI-powered digital learning, trainer competency mapping, and organizational capacity building.
              </p>
            </div>

            <div>
              <h4 className="mb-3 text-xs font-extrabold uppercase tracking-wider text-white">Quick Links</h4>
              <ul className="space-y-2 text-xs">
                {navLinks.map((l) => (
                  <li key={l.label}>
                    <a href={l.href} className="hover:text-[#5ee3b4]">
                      {l.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h4 className="mb-3 text-xs font-extrabold uppercase tracking-wider text-white">Legal & Trust</h4>
              <ul className="space-y-2 text-xs">
                <li>
                  <button type="button" onClick={() => setLegalModal('privacy')} className="hover:text-[#5ee3b4]">
                    Privacy Policy
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => setLegalModal('terms')} className="hover:text-[#5ee3b4]">
                    Terms of Service
                  </button>
                </li>
                <li>
                  <Link to="/login" className="hover:text-[#5ee3b4]">
                    Admin Portal
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h4 className="mb-3 text-xs font-extrabold uppercase tracking-wider text-white">Contact</h4>
              <ul className="space-y-2 text-xs">
                <li className="flex items-center gap-2">
                  <Mail className="h-3.5 w-3.5 text-[#3aa17e]" /> support@capacityconnect.io
                </li>
                <li className="flex items-center gap-2">
                  <Phone className="h-3.5 w-3.5 text-[#f58a1f]" /> +91 90000 00001
                </li>
                <li className="flex items-center gap-2">
                  <MapPin className="h-3.5 w-3.5 text-[#4f8fc9]" /> National Digital Learning Hub
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-10 flex flex-col items-center justify-between gap-2 border-t border-white/10 pt-6 text-xs text-slate-500 sm:flex-row">
            <p>© {new Date().getFullYear()} Capacity Connect. All rights reserved.</p>
            <p>Built for Hackathon Demonstration • MERN + Tailwind + Recharts</p>
          </div>
        </div>
      </footer>

      <Modal
        open={Boolean(legalModal)}
        onClose={() => setLegalModal(null)}
        title={legalModal === 'privacy' ? 'Privacy Policy' : 'Terms of Service'}
      >
        <p className="text-sm leading-relaxed text-slate-600">
          {legalModal === 'privacy'
            ? 'Capacity Connect stores user profile data, course enrollments, assessments, and certificates securely using encrypted password hashing (bcrypt), JWT session tokens, and role-based access enforcement. No credentials or private tokens are ever exposed to client bundles.'
            : 'Users agree to maintain accurate profile details, respect assessment integrity rules, and upload only authorized training content. Admin accounts cannot be self-assigned publicly and approve new registrations to safeguard organizational cohorts.'}
        </p>
      </Modal>
    </div>
  );
}
