import React, { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Award,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  ExternalLink,
  FileText,
  History,
  Play,
  Radio,
  Video,
} from 'lucide-react';

const extractYouTubeId = (raw) => {
  if (!raw) return null;
  try {
    const u = new URL(raw);
    if (u.hostname.includes('youtube.com')) {
      const v = u.searchParams.get('v');
      if (v) return v;
      const parts = u.pathname.split('/embed/');
      if (parts[1]) return parts[1].split('?')[0];
    }
    if (u.hostname === 'youtu.be') {
      const id = u.pathname.replace('/', '').split('?')[0];
      if (id) return id;
    }
  } catch (_) {}
  return null;
};

let ytApiPromise = null;
const loadYouTubeAPI = () => {
  if (typeof window === 'undefined') return Promise.resolve(null);
  if (window.YT?.Player) return Promise.resolve(window.YT);
  if (ytApiPromise) return ytApiPromise;
  ytApiPromise = new Promise((resolve) => {
    const prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      prev?.();
      resolve(window.YT);
    };
    const tag = document.createElement('script');
    tag.src = 'https://www.youtube.com/iframe_api';
    document.body.appendChild(tag);
  });
  return ytApiPromise;
};

function YouTubeModulePlayer({ videoId, title, onEnded }) {
  const hostRef = useRef(null);
  const endedRef = useRef(onEnded);
  endedRef.current = onEnded;

  useEffect(() => {
    let player = null;
    let active = true;
    loadYouTubeAPI().then((YT) => {
      if (!active || !hostRef.current || !YT?.Player) return;
      player = new YT.Player(hostRef.current, {
        videoId,
        width: '100%',
        height: '100%',
        playerVars: { rel: 0, modestbranding: 1, origin: window.location.origin },
        events: {
          onStateChange: (event) => {
            if (event.data === 0) {
              endedRef.current?.();
            }
          },
        },
      });
    });
    return () => {
      active = false;
      try { player?.destroy?.(); } catch (_) {}
    };
  }, [videoId]);

  return (
    <div className="aspect-video w-full overflow-hidden rounded-xl bg-black" aria-label={title}>
      <div ref={hostRef} className="h-full w-full" />
    </div>
  );
}
import api, { getErrorMessage, resolveMediaUrl } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { Avatar, Badge, LoadingState, StarRating } from '../../components/UIPrimitives';

export default function CourseDetailPage() {
  const { id } = useParams();
  const toast = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [activeVideo, setActiveVideo] = useState(null); // { modId, key, title, url, isLiveReplay }
  const [watchedPrevKeys, setWatchedPrevKeys] = useState(new Set());

  const load = async () => {
    try {
      const res = await api.get(`/courses/${id}`);
      setData(res.data);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [id]);

  const handleEnroll = async () => {
    setBusy(true);
    try {
      const res = await api.post(`/courses/${id}/enroll`);
      toast.success(res.data.message);
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const markComplete = async (payload) => {
    setBusy(true);
    try {
      const res = await api.put(`/courses/${id}/progress`, payload);
      toast.success(res.data.message);
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const handleVideoEnded = async (modId) => {
    if (!myEnrollment) return;
    if (doneModules.has(String(modId))) return;
    toast.success('Video completed — marking module as Done!');
    await markComplete({ moduleId: modId });
  };

  const handleClaimCertificate = async () => {
    setBusy(true);
    try {
      const res = await api.post(`/engagement/certificates/claim/${id}`);
      toast.success(res.data.message);
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <LoadingState label="Loading course details..." />;
  if (!data?.course) return <p className="text-sm text-slate-500">Course not found.</p>;

  const { course, resources = [], assessments = [], feedback = [], myEnrollment } = data;
  const doneModules = new Set((myEnrollment?.completedModuleIds || []).map(String));
  const doneResources = new Set((myEnrollment?.completedResourceIds || []).map(String));

  return (
    <div className="space-y-6">
      <Link
        to="/trainee/marketplace"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-indigo-600"
      >
        <ArrowLeft className="h-4 w-4" /> Back to Training Marketplace
      </Link>

      {/* Course Hero */}
      <div className="bg-chalk-grid rounded-3xl p-6 text-white shadow-card sm:p-8">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="max-w-3xl">
            <div className="flex flex-wrap gap-2">
              <Badge tone="orange">{course.difficulty}</Badge>
              <Badge tone="emerald">{course.category}</Badge>
              <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-3 py-0.5 text-xs font-semibold">
                <Clock className="h-3.5 w-3.5" /> {course.duration}
              </span>
            </div>
            <h1 className="font-display-bold mt-3 text-2xl uppercase sm:text-3xl">{course.title}</h1>
            <p className="mt-2 text-sm leading-relaxed text-slate-300">{course.description}</p>
            <div className="mt-4 flex items-center gap-3">
              <Avatar name={course.trainer?.fullName} src={course.trainer?.avatarUrl} size="sm" />
              <span className="text-sm font-semibold text-[#fff1ce]">
                Trainer: {course.trainer?.fullName}
              </span>
            </div>
          </div>

          <div className="min-w-[230px] rounded-2xl border border-white/15 bg-white/10 p-5 backdrop-blur">
            {myEnrollment ? (
              <>
                <div className="flex justify-between text-xs font-bold">
                  <span>Your Progress</span>
                  <span className="text-[#f9b932]">{myEnrollment.completionPercentage}%</span>
                </div>
                <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-white/20">
                  <div
                    className="h-full rounded-full bg-[#3aa17e]"
                    style={{ width: `${myEnrollment.completionPercentage}%` }}
                  />
                </div>
                <div className="mt-4 space-y-2">
                  {myEnrollment.completionPercentage < 100 && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => markComplete({ completionPercentage: 100 })}
                      className="btn-emerald w-full !py-2 text-xs"
                    >
                      Mark Course Completed
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleClaimCertificate}
                    className="btn-orange w-full !py-2 text-xs"
                  >
                    <Award className="h-4 w-4" /> Claim Certificate
                  </button>
                </div>
              </>
            ) : (
              <button
                type="button"
                disabled={busy}
                onClick={handleEnroll}
                className="btn-orange w-full"
              >
                {busy ? 'Enrolling...' : 'Enroll In Course'}
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          {/* Learning Objectives & Skills */}
          <div className="dash-card">
            <h2 className="text-base font-bold text-slate-900">Learning Objectives</h2>
            <ul className="mt-3 space-y-2">
              {(course.learningObjectives || []).map((obj, idx) => (
                <li key={idx} className="flex items-start gap-2 text-sm text-slate-700">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#3aa17e]" />
                  <span>{obj}</span>
                </li>
              ))}
            </ul>
            {(course.requiredSkills || []).length > 0 && (
              <div className="mt-4 border-t border-slate-100 pt-4">
                <p className="mb-2 text-xs font-bold uppercase text-slate-500">Required Skills</p>
                <div className="flex flex-wrap gap-2">
                  {course.requiredSkills.map((s) => (
                    <Badge key={s} tone="indigo">{s}</Badge>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Modules with Live Video Session + Recorded Video + Trainer Connection */}
          <div className="dash-card">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-bold text-slate-900">Course Modules — Live & Recorded Classes</h2>
              <div className="flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-semibold text-slate-700">
                <Avatar name={course.trainer?.fullName} src={course.trainer?.avatarUrl} size="sm" />
                <span>Instructor: {course.trainer?.fullName}</span>
              </div>
            </div>
            <div className="mt-3 space-y-4">
              {(course.modules || []).length === 0 ? (
                <p className="text-sm text-slate-500">No structured modules added yet.</p>
              ) : (
                course.modules.map((mod, idx) => {
                  const modId = String(mod._id || mod.id || idx);
                  const completed = doneModules.has(modId);
                  const isLive = mod.liveStatus === 'live';
                  const prevVideos = Array.isArray(mod.previousVideos) ? mod.previousVideos : [];
                  const activeForMod = activeVideo?.modId === modId ? activeVideo : null;
                  const activeYtId = extractYouTubeId(activeForMod?.url);
                  const activeIsDirect = activeForMod?.url && /\.(mp4|webm|ogg)(\?|$)/i.test(activeForMod.url);
                  const liveReplayKey = `${modId}:live-replay`;
                  const isReplayOpen = activeForMod?.key === liveReplayKey;

                  return (
                    <div
                      key={modId}
                      className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
                    >
                      {/* Module Header */}
                      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 bg-slate-50/70 px-4 py-3">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="text-sm font-bold text-slate-900">
                              {idx + 1}. {mod.title}
                            </p>
                            {isLive ? (
                              <span className="inline-flex items-center gap-1 rounded-full bg-rose-600 px-2.5 py-0.5 text-[10px] font-extrabold uppercase text-white">
                                <Radio className="h-3 w-3 animate-pulse" /> Live Now
                              </span>
                            ) : mod.liveStatus === 'ended' ? (
                              <Badge tone="slate">Live Ended</Badge>
                            ) : (
                              <Badge tone="indigo">Upcoming Live</Badge>
                            )}
                          </div>
                          <p className="mt-0.5 text-xs text-slate-500">
                            {mod.durationMinutes} min • Hosted by <strong className="text-slate-700">{course.trainer?.fullName}</strong>
                            {mod.liveScheduledAt && (
                              <> • {new Date(mod.liveScheduledAt).toLocaleString()}</>
                            )}
                          </p>
                        </div>

                        {myEnrollment && (
                          <button
                            type="button"
                            disabled={completed || busy}
                            onClick={() => markComplete({ moduleId: modId })}
                            className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                              completed
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-indigo-600 text-white hover:bg-indigo-700'
                            }`}
                          >
                            {completed ? '✓ Completed' : 'Mark Done'}
                          </button>
                        )}
                      </div>

                      {/* Step 1: Live Video Session | Step 2: Recorded Video */}
                      <div className="grid gap-3 p-4 sm:grid-cols-2">
                        {/* Live Video Card */}
                        <div className={`flex items-center justify-between gap-3 rounded-xl border p-3 ${isLive ? 'border-rose-200 bg-rose-50/60' : 'border-slate-200 bg-slate-50'}`}>
                          <div className="flex items-center gap-2.5">
                            <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-white ${isLive ? 'bg-rose-600' : 'bg-indigo-600'}`}>
                              <Radio className={`h-4 w-4 ${isLive ? 'animate-pulse' : ''}`} />
                            </div>
                            <div>
                              <p className="text-xs font-bold text-slate-900">1. Live Video Session</p>
                              <p className="text-[11px] text-slate-500">
                                {isLive ? `Live with ${course.trainer?.fullName}` : 'Trainer-hosted room'}
                              </p>
                            </div>
                          </div>
                          {mod.liveUrl ? (
                            <Link
                              to={`/trainee/courses/${id}/live/${modId}`}
                              className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-bold text-white transition ${
                                isLive ? 'bg-rose-600 hover:bg-rose-700' : 'bg-indigo-600 hover:bg-indigo-700'
                              }`}
                            >
                              {isLive ? 'Join Live' : 'Open Room'}
                            </Link>
                          ) : (
                            <span className="text-[11px] text-slate-400">Not scheduled</span>
                          )}
                        </div>

                        {/* Recorded Video of THIS Live Class */}
                        <div className="flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50/50 p-3">
                          <div className="flex items-center gap-2.5">
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#3aa17e] text-white">
                              <Video className="h-4 w-4" />
                            </div>
                            <div>
                              <p className="text-xs font-bold text-slate-900">2. Recording of This Live Video</p>
                              <p className="text-[11px] text-slate-600">
                                {mod.recordingDuration ? `${mod.recordingDuration} • ` : ''}
                                {isLive ? 'Replay of live session (updates post-class)' : mod.liveStatus === 'ended' ? 'Full live session replay' : 'Same live class replay'}
                              </p>
                            </div>
                          </div>
                          {mod.recordedUrl ? (
                            <button
                              type="button"
                              onClick={() =>
                                setActiveVideo(
                                  isReplayOpen
                                    ? null
                                    : {
                                        modId,
                                        key: liveReplayKey,
                                        title: mod.liveRecordingTitle || `Live Session Replay: ${mod.title}`,
                                        url: mod.recordedUrl,
                                        isLiveReplay: true,
                                      }
                                )
                              }
                              className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#3aa17e] px-3 py-1.5 text-xs font-bold text-white transition hover:bg-[#2f8b6c]"
                            >
                              <Play className="h-3 w-3 fill-current" />
                              {isReplayOpen ? 'Hide' : 'Watch Replay'}
                            </button>
                          ) : (
                            <span className="text-[11px] text-slate-400">After live ends</span>
                          )}
                        </div>
                      </div>

                      {/* 3. Previous Videos Taught */}
                      {prevVideos.length > 0 && (
                        <div className="border-t border-slate-100 bg-slate-50/60 px-4 py-3">
                          <p className="mb-2 flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wide text-slate-600">
                            <History className="h-3.5 w-3.5 text-indigo-600" />
                            3. Previous Videos Taught ({prevVideos.length})
                          </p>
                          <div className="space-y-2">
                            {prevVideos.map((pv, pIdx) => {
                              const pvKey = `${modId}:prev:${pv.id || pIdx}`;
                              const isPvOpen = activeForMod?.key === pvKey;
                              const isPvWatched = watchedPrevKeys.has(pvKey);
                              return (
                                <div
                                  key={pvKey}
                                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2"
                                >
                                  <div className="min-w-0">
                                    <p className="truncate text-xs font-bold text-slate-800">{pv.title}</p>
                                    <p className="text-[11px] text-slate-500">
                                      {pv.duration || 'Recorded'}
                                      {pv.taughtAt ? ` • Taught ${pv.taughtAt}` : ''}
                                      {pv.instructor ? ` • ${pv.instructor}` : ''}
                                      {isPvWatched && (
                                        <span className="ml-2 font-bold text-emerald-600">✓ Watched</span>
                                      )}
                                    </p>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setActiveVideo(
                                        isPvOpen
                                          ? null
                                          : {
                                              modId,
                                              key: pvKey,
                                              title: pv.title,
                                              url: pv.url,
                                              isLiveReplay: false,
                                            }
                                      )
                                    }
                                    className={`inline-flex shrink-0 items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                                      isPvOpen
                                        ? 'bg-indigo-700 text-white'
                                        : 'bg-indigo-50 text-indigo-700 hover:bg-indigo-100'
                                    }`}
                                  >
                                    <Play className="h-3 w-3 fill-current" />
                                    {isPvOpen ? 'Hide' : 'Watch'}
                                  </button>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {/* Inline Player for Live Session Replay or Previous Taught Video */}
                      {activeForMod && (
                        <div className="border-t border-slate-100 bg-[#141512] p-3">
                          <div className="mb-2 flex flex-wrap items-center justify-between gap-2 px-1">
                            <span className="text-xs font-bold text-white">
                              {activeForMod.isLiveReplay ? '🔴 Live Session Replay: ' : '📚 Previous Video: '}
                              {activeForMod.title}
                            </span>
                            <button
                              type="button"
                              onClick={() => setActiveVideo(null)}
                              className="text-[11px] font-semibold text-slate-300 hover:text-white"
                            >
                              Close player
                            </button>
                          </div>
                          {activeYtId ? (
                            <YouTubeModulePlayer
                              key={activeForMod.key}
                              videoId={activeYtId}
                              title={activeForMod.title}
                              onEnded={() => {
                                if (activeForMod.isLiveReplay) handleVideoEnded(modId);
                                else {
                                  setWatchedPrevKeys((prev) => new Set([...prev, activeForMod.key]));
                                  toast.success('Previous lecture marked as Watched!');
                                }
                              }}
                            />
                          ) : activeIsDirect ? (
                            <video
                              key={activeForMod.key}
                              src={activeForMod.url}
                              controls
                              onEnded={() => {
                                if (activeForMod.isLiveReplay) handleVideoEnded(modId);
                                else {
                                  setWatchedPrevKeys((prev) => new Set([...prev, activeForMod.key]));
                                  toast.success('Previous lecture marked as Watched!');
                                }
                              }}
                              className="aspect-video w-full rounded-xl bg-black"
                            />
                          ) : (
                            <div className="flex items-center justify-between rounded-xl bg-white/10 p-4 text-xs text-white">
                              <span>Video link ready:</span>
                              <a
                                href={activeForMod.url}
                                target="_blank"
                                rel="noreferrer"
                                onClick={() => {
                                  if (activeForMod.isLiveReplay) handleVideoEnded(modId);
                                  else setWatchedPrevKeys((prev) => new Set([...prev, activeForMod.key]));
                                }}
                                className="btn-emerald !py-1.5 text-xs"
                              >
                                Open Video <ExternalLink className="h-3 w-3" />
                              </a>
                            </div>
                          )}
                          <p className="mt-2 flex items-center justify-between px-1 text-[11px] text-slate-300">
                            <span>
                              {activeForMod.isLiveReplay
                                ? completed
                                  ? '✓ Module completed — progress saved to Supabase.'
                                  : myEnrollment
                                    ? 'Finish watching the live class recording to automatically mark this module as Done.'
                                    : 'Enroll in this course to automatically track completion.'
                                : watchedPrevKeys.has(activeForMod.key)
                                  ? '✓ You finished watching this previous taught lecture.'
                                  : 'Watch this earlier class anytime to strengthen your fundamentals.'}
                            </span>
                            {activeForMod.isLiveReplay && myEnrollment && !completed && (
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => handleVideoEnded(modId)}
                                className="font-bold text-[#5ee3b4] hover:underline"
                              >
                                Mark done now
                              </button>
                            )}
                          </p>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Course Materials */}
          <div className="dash-card">
            <h2 className="text-base font-bold text-slate-900">Learning Materials</h2>
            <div className="mt-3 space-y-2.5">
              {resources.length === 0 ? (
                <p className="text-sm text-slate-500">No resources uploaded yet.</p>
              ) : (
                resources.map((res) => {
                  const href = res.externalUrl || resolveMediaUrl(res.fileUrl);
                  const done = doneResources.has(String(res._id));
                  return (
                    <div
                      key={res._id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50 px-4 py-3"
                    >
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                          {res.contentType === 'video' ? <Video className="h-4 w-4" /> : <FileText className="h-4 w-4" />}
                        </div>
                        <div>
                          <p className="text-sm font-bold text-slate-900">{res.title}</p>
                          <p className="text-xs capitalize text-slate-500">{res.contentType.replace('_', ' ')}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {href && (
                          <a
                            href={href}
                            target="_blank"
                            rel="noreferrer"
                            className="btn-secondary !px-3 !py-1.5 text-xs"
                          >
                            Open <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                        {myEnrollment && !done && (
                          <button
                            type="button"
                            onClick={() => markComplete({ resourceId: res._id })}
                            className="btn-emerald !px-3 !py-1.5 text-xs"
                          >
                            Done
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* Right sidebar: Assessments & Reviews */}
        <div className="space-y-6 lg:col-span-4">
          <div className="dash-card">
            <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
              <ClipboardCheck className="h-5 w-5 text-[#f58a1f]" /> Course Assessments
            </h2>
            <div className="mt-3 space-y-2.5">
              {assessments.length === 0 ? (
                <p className="text-sm text-slate-500">No published tests yet.</p>
              ) : (
                assessments.map((a) => (
                  <Link
                    key={a._id}
                    to="/trainee/assessments"
                    className="block rounded-xl bg-slate-50 p-3 hover:bg-indigo-50"
                  >
                    <p className="text-sm font-bold text-slate-900">{a.title}</p>
                    <p className="text-xs text-slate-500">
                      {a.durationMinutes} min • Due {new Date(a.deadline).toLocaleDateString()}
                    </p>
                  </Link>
                ))
              )}
            </div>
          </div>

          <div className="dash-card">
            <h2 className="text-base font-bold text-slate-900">Trainee Feedback</h2>
            <div className="mt-3 space-y-3">
              {feedback.length === 0 ? (
                <p className="text-sm text-slate-500">Be the first to share feedback on this course.</p>
              ) : (
                feedback.map((fb) => (
                  <div key={fb._id} className="rounded-xl bg-slate-50 p-3 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-800">{fb.submittedBy?.fullName}</span>
                      <StarRating value={fb.rating} />
                    </div>
                    <p className="mt-1.5 text-slate-600">{fb.review}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
