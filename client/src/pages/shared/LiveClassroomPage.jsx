import React, { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  MessageCircleQuestion,
  Mic,
  PenTool,
  Radio,
  Save,
  Send,
  Type,
  Video,
} from 'lucide-react';
import { supabase } from '../../services/supabaseClient';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { Avatar, Badge, LoadingState } from '../../components/UIPrimitives';

const extractYouTubeId = (raw) => {
  if (!raw) return null;
  try {
    const u = new URL(raw);
    if (u.hostname.includes('youtube.com')) {
      const v = u.searchParams.get('v');
      if (v) return v;
      const p = u.pathname.split('/embed/');
      if (p[1]) return p[1].split('?')[0];
    }
    if (u.hostname === 'youtu.be') return u.pathname.replace('/', '').split('?')[0];
  } catch (_) {}
  return null;
};

export default function LiveClassroomPage({ role = 'trainee' }) {
  const { id: courseId, moduleId } = useParams();
  const { user } = useAuth();
  const toast = useToast();
  const isHost = role === 'trainer' || role === 'admin';

  const [room, setRoom] = useState(null);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState('whiteboard'); // whiteboard | live_stream | recording
  const [boardTitle, setBoardTitle] = useState('');
  const [boardContent, setBoardContent] = useState('');
  const [savingBoard, setSavingBoard] = useState(false);

  const [doubtText, setDoubtText] = useState('');
  const [sending, setSending] = useState(false);
  const inputRef = useRef(null);
  const msgEndRef = useRef(null);

  const loadRoom = async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('course-enroll', {
        body: { action: 'get_live_room', courseId, moduleId },
      });
      if (error || !data?.success) {
        if (!silent) toast.error(data?.message || 'Unable to load live classroom.');
        return;
      }
      setRoom(data);
      if (!silent) {
        setBoardTitle(data.board?.board_title || '');
        setBoardContent(data.board?.board_content || '');
        if (data.board?.active_mode) setViewMode(data.board.active_mode);
      } else if (!isHost && data.board) {
        // Trainees stay synced live with trainer's latest board updates!
        setBoardTitle(data.board.board_title || '');
        setBoardContent(data.board.board_content || '');
      }
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    loadRoom(false);
    const poll = setInterval(() => loadRoom(true), 4000);
    return () => clearInterval(poll);
  }, [courseId, moduleId]);

  useEffect(() => {
    msgEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [room?.messages?.length]);

  const sendDoubt = async (e) => {
    e.preventDefault();
    const clean = doubtText.trim();
    if (!clean || sending) return;
    setSending(true);
    try {
      const { data, error } = await supabase.functions.invoke('course-enroll', {
        body: {
          action: 'post_live_message',
          profileId: user?._id || user?.id,
          courseId,
          moduleId,
          message: clean,
        },
      });
      if (error || !data?.success) return toast.error(data?.message || 'Failed to send message.');
      setDoubtText('');
      toast.success(isHost ? 'Reply sent to class!' : 'Doubt sent to trainer!');
      loadRoom(true);
    } finally {
      setSending(false);
    }
  };

  const broadcastBoard = async (overrideMode) => {
    setSavingBoard(true);
    try {
      const nextMode = overrideMode || viewMode;
      const { data, error } = await supabase.functions.invoke('course-enroll', {
        body: {
          action: 'update_live_board',
          profileId: user?._id || user?.id,
          courseId,
          moduleId,
          boardTitle,
          boardContent,
          activeMode: nextMode,
        },
      });
      if (error || !data?.success) return toast.error(data?.message || 'Unable to update board.');
      setViewMode(nextMode);
      toast.success('Broadcast live to all students!');
      loadRoom(true);
    } finally {
      setSavingBoard(false);
    }
  };

  const resolveDoubt = async (messageId) => {
    const { data } = await supabase.functions.invoke('course-enroll', {
      body: {
        action: 'update_live_board',
        profileId: user?._id || user?.id,
        resolveMessageId: messageId,
      },
    });
    if (data?.success) {
      toast.success('Doubt marked resolved.');
      loadRoom(true);
    }
  };

  if (loading) return <LoadingState label="Joining live classroom..." />;
  if (!room) return <p className="text-sm text-slate-500">Live classroom not found.</p>;

  const mod = room.module || {};
  const trainer = room.trainer || {};
  const isLive = mod.liveStatus === 'live';
  const ytId = extractYouTubeId(mod.recordedUrl);
  const backTo =
    role === 'admin'
      ? '/admin/sessions'
      : isHost
        ? '/trainer/courses'
        : `/trainee/courses/${courseId}`;

  return (
    <div className="space-y-4">
      {/* Top Studio Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-gradient-to-r from-[#1d4ed8] via-[#2563eb] to-[#0ea5e9] px-5 py-3.5 text-white shadow-card">
        <div className="flex items-center gap-3">
          <Link
            to={backTo}
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-white/15 transition hover:bg-white/25"
            title="Back to course"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-rose-500 px-2.5 py-0.5 text-[10px] font-extrabold uppercase">
                <Radio className="h-3 w-3 animate-pulse" /> {isLive ? 'Live Class' : 'Classroom'}
              </span>
              <span className="text-xs font-semibold text-blue-100">{room.course?.title}</span>
            </div>
            <h1 className="text-base font-extrabold sm:text-lg">{mod.title || 'Live Lesson'}</h1>
          </div>
        </div>

        {/* Mode Switcher */}
        <div className="flex flex-wrap gap-1.5 rounded-xl bg-black/20 p-1 text-xs font-bold">
          {[
            { id: 'whiteboard', label: 'Lesson Board', icon: PenTool },
            { id: 'live_stream', label: 'Live Video Call', icon: Video },
            { id: 'recording', label: 'Recording', icon: Radio },
          ].map((m) => {
            const Icon = m.icon;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => (isHost ? broadcastBoard(m.id) : setViewMode(m.id))}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 transition ${
                  viewMode === m.id ? 'bg-white text-blue-700 shadow' : 'text-blue-50 hover:bg-white/10'
                }`}
              >
                <Icon className="h-3.5 w-3.5" /> {m.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Reference Layout: Main Teaching Screen (Left ~70%) + Trainer Feed & Doubts (Right ~30%) */}
      <div className="grid gap-4 rounded-3xl bg-gradient-to-br from-sky-100 via-blue-50 to-indigo-100 p-3 shadow-card lg:grid-cols-12 sm:p-4">
        {/* ================= MAIN LESSON SCREEN ================= */}
        <div className="flex flex-col overflow-hidden rounded-2xl border-2 border-white bg-white shadow-md lg:col-span-8">
          <div className="flex items-center justify-between border-b border-slate-100 bg-sky-50/70 px-4 py-2.5">
            <div className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-rose-400" />
              <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
              <span className="ml-2 text-xs font-bold text-slate-700">
                {viewMode === 'whiteboard'
                  ? boardTitle || mod.title
                  : viewMode === 'live_stream'
                    ? `Live Video Room — ${trainer.fullName}`
                    : `Recorded Lecture — ${mod.title}`}
              </span>
            </div>
            {isHost && viewMode === 'whiteboard' && (
              <button
                type="button"
                disabled={savingBoard}
                onClick={() => broadcastBoard('whiteboard')}
                className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-3 py-1 text-xs font-bold text-white hover:bg-blue-700"
              >
                <Save className="h-3.5 w-3.5" /> {savingBoard ? 'Syncing...' : 'Broadcast Live'}
              </button>
            )}
          </div>

          <div className="relative flex min-h-[420px] flex-1 bg-white">
            {/* Subtle left whiteboard tool rail matching reference picture */}
            {viewMode === 'whiteboard' && (
              <div className="hidden w-11 shrink-0 flex-col items-center gap-4 border-r border-slate-100 bg-sky-50/40 py-5 text-blue-500 sm:flex">
                <PenTool className="h-4 w-4" />
                <Type className="h-4 w-4" />
                <MessageCircleQuestion className="h-4 w-4" />
              </div>
            )}

            {viewMode === 'whiteboard' ? (
              isHost ? (
                <div className="flex flex-1 flex-col gap-3 p-5 sm:p-7">
                  <input
                    value={boardTitle}
                    onChange={(e) => setBoardTitle(e.target.value)}
                    placeholder="Lesson Title..."
                    className="rounded-xl border border-slate-200 px-3.5 py-2 text-base font-extrabold text-slate-900 focus:border-blue-500 focus:outline-none"
                  />
                  <textarea
                    value={boardContent}
                    onChange={(e) => setBoardContent(e.target.value)}
                    placeholder="Write formulas, code steps, or key lesson notes here and click Broadcast Live..."
                    className="flex-1 resize-none rounded-xl border border-slate-200 bg-sky-50/20 p-4 font-mono text-lg leading-relaxed text-slate-800 focus:border-blue-500 focus:outline-none"
                  />
                </div>
              ) : (
                <div className="flex flex-1 flex-col justify-center bg-gradient-to-br from-white via-sky-50/30 to-white p-6 sm:p-10">
                  <p className="mb-3 text-xs font-bold uppercase tracking-widest text-blue-600">
                    Trainer Live Board • Auto-Synced
                  </p>
                  <h2 className="mb-5 text-xl font-extrabold text-slate-900 sm:text-2xl">
                    {boardTitle || mod.title}
                  </h2>
                  <pre className="whitespace-pre-wrap font-sans text-lg font-semibold leading-loose text-slate-800 sm:text-2xl">
                    {boardContent}
                  </pre>
                </div>
              )
            ) : viewMode === 'live_stream' ? (
              mod.liveUrl ? (
                <div className="flex flex-1 flex-col">
                  <iframe
                    src={`${mod.liveUrl}#config.prejoinPageEnabled=false`}
                    title="Live video classroom"
                    className="min-h-[420px] w-full flex-1 bg-slate-900"
                    allow="camera; microphone; fullscreen; display-capture; autoplay"
                    allowFullScreen
                  />
                  <div className="flex items-center justify-between bg-slate-900 px-4 py-2 text-xs text-slate-300">
                    <span>Having trouble with embedded camera permissions?</span>
                    <a href={mod.liveUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-bold text-sky-400 hover:underline">
                      Open in new window <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                </div>
              ) : (
                <div className="flex flex-1 items-center justify-center p-8 text-sm text-slate-500">
                  Trainer has not published a live call link yet.
                </div>
              )
            ) : ytId ? (
              <iframe
                src={`https://www.youtube-nocookie.com/embed/${ytId}?rel=0`}
                title="Recorded lecture"
                className="min-h-[420px] w-full flex-1 bg-black"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            ) : (
              <div className="flex flex-1 items-center justify-center p-8 text-sm text-slate-500">
                No recorded video linked yet.
              </div>
            )}
          </div>
        </div>

        {/* ================= RIGHT SIDEBAR: TRAINER FEED + DOUBTS ================= */}
        <div className="flex flex-col gap-4 lg:col-span-4">
          {/* Top Card: Trainer Camera / Live Presence Card */}
          <div className="overflow-hidden rounded-2xl border-2 border-white bg-white shadow-md">
            <div className="relative flex flex-col items-center justify-center bg-gradient-to-br from-[#1d4ed8] via-[#2563eb] to-[#38bdf8] px-4 py-5 text-white">
              <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-rose-500 px-2.5 py-0.5 text-[10px] font-extrabold uppercase shadow">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-white" />
                {isHost ? 'Hosting' : isLive ? 'Trainer Live' : 'Instructor'}
              </span>
              <span className="absolute right-3 top-3 flex h-7 w-7 items-center justify-center rounded-full bg-white/20 backdrop-blur">
                <Mic className="h-3.5 w-3.5 text-white" />
              </span>
              <div className="mt-2 rounded-full border-4 border-white/80 shadow-xl">
                <Avatar name={trainer.fullName} src={trainer.avatarUrl} size="lg" />
              </div>
              <h3 className="mt-2.5 text-sm font-extrabold">{trainer.fullName}</h3>
              <p className="text-[11px] font-medium text-blue-100">{trainer.designation}</p>
            </div>
            <div className="flex items-center justify-between bg-sky-50 px-4 py-2 text-[11px] font-semibold text-slate-600">
              <span className="text-emerald-700">● Connected live</span>
              <button
                type="button"
                onClick={() => inputRef.current?.focus()}
                className="font-bold text-blue-600 hover:underline"
              >
                Ask a doubt →
              </button>
            </div>
          </div>

          {/* Bottom Card: Live Doubts & Q&A Section */}
          <div className="flex flex-1 flex-col overflow-hidden rounded-2xl border-2 border-white bg-white shadow-md">
            <div className="flex items-center justify-between border-b border-slate-100 bg-sky-50/70 px-4 py-2.5">
              <h3 className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wide text-blue-900">
                <MessageCircleQuestion className="h-4 w-4 text-blue-600" />
                Live Doubts & Chat
              </h3>
              <Badge tone="indigo">{(room.messages || []).length}</Badge>
            </div>

            <div className="max-h-[260px] flex-1 space-y-2.5 overflow-y-auto p-3.5">
              {(room.messages || []).length === 0 ? (
                <p className="py-10 text-center text-xs text-slate-400">
                  No doubts yet. Ask the trainer a question below!
                </p>
              ) : (
                room.messages.map((m) => {
                  const fromTrainer = m.sender_role === 'trainer' || m.sender_role === 'admin';
                  return (
                    <div
                      key={m.id}
                      className={`rounded-xl p-2.5 text-xs ${
                        fromTrainer
                          ? 'border border-emerald-200 bg-emerald-50/80'
                          : 'border border-slate-100 bg-slate-50'
                      }`}
                    >
                      <div className="mb-1 flex items-center justify-between gap-2">
                        <span className={`font-bold ${fromTrainer ? 'text-emerald-800' : 'text-blue-900'}`}>
                          {m.sender_name}
                          {fromTrainer && (
                            <span className="ml-1.5 rounded bg-emerald-600 px-1.5 py-0.5 text-[9px] uppercase text-white">
                              Trainer
                            </span>
                          )}
                        </span>
                        {!fromTrainer && (
                          m.is_resolved ? (
                            <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-emerald-700">
                              <CheckCircle2 className="h-3 w-3" /> Resolved
                            </span>
                          ) : isHost ? (
                            <button
                              type="button"
                              onClick={() => resolveDoubt(m.id)}
                              className="text-[10px] font-bold text-blue-600 hover:underline"
                            >
                              Mark resolved
                            </button>
                          ) : null
                        )}
                      </div>
                      <p className="leading-relaxed text-slate-700">{m.message}</p>
                    </div>
                  );
                })
              )}
              <div ref={msgEndRef} />
            </div>

            <form onSubmit={sendDoubt} className="flex gap-2 border-t border-slate-100 bg-white p-3">
              <input
                ref={inputRef}
                value={doubtText}
                onChange={(e) => setDoubtText(e.target.value)}
                placeholder={isHost ? 'Answer a student doubt...' : 'Ask the trainer a doubt...'}
                className="dash-input !py-2 text-xs"
              />
              <button type="submit" disabled={sending} className="btn-primary shrink-0 !bg-blue-600 !px-3 !py-2 hover:!bg-blue-700">
                <Send className="h-3.5 w-3.5" />
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
