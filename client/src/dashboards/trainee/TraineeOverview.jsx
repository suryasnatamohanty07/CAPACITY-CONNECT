import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  TrendingUp,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import api, { getErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { Badge, LoadingState, StatCard } from '../../components/UIPrimitives';

export default function TraineeOverview() {
  const { user } = useAuth();
  const toast = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await api.get('/courses/trainee/overview');
        setData(res.data);
      } catch (err) {
        toast.error(getErrorMessage(err));
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  if (loading) return <LoadingState label="Preparing your learning overview..." />;
  const stats = data?.stats || {};

  return (
    <div className="space-y-6">
      {/* Welcome Banner with signature subtle dark-grid aesthetic */}
      <div className="bg-chalk-grid flex flex-col justify-between gap-5 rounded-3xl p-6 text-white shadow-card sm:flex-row sm:items-center sm:p-8">
        <div>
          <span className="inline-block rounded-full bg-[#3aa17e]/20 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#5ee3b4]">
            Trainee Hub
          </span>
          <h1 className="font-display-bold mt-2 text-2xl uppercase sm:text-3xl">
            Welcome back, <span className="text-[#fff1ce]">{user?.fullName?.split(' ')[0]}!</span>
          </h1>
          <p className="mt-1.5 max-w-xl text-sm text-slate-300">
            Track your active courses, upcoming MCQ deadlines, earned certifications, and recommended learning tracks.
          </p>
        </div>
        <div className="min-w-[210px] rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur">
          <div className="flex items-center justify-between text-xs font-semibold">
            <span className="text-slate-200">Profile Completion</span>
            <span className="text-[#f9b932]">{stats.profileCompletion || 0}%</span>
          </div>
          <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-white/20">
            <div
              className="h-full rounded-full bg-[#3aa17e] transition-all"
              style={{ width: `${stats.profileCompletion || 0}%` }}
            />
          </div>
          <Link
            to="/trainee/profile"
            className="mt-2.5 inline-flex items-center gap-1 text-xs font-bold text-[#fff1ce] hover:text-[#f58a1f]"
          >
            Complete profile <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      {/* Stat Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <StatCard icon={BookOpen} label="Enrolled Courses" value={stats.totalEnrolled || 0} color="indigo" />
        <StatCard icon={CheckCircle2} label="Completed" value={stats.completedCourses || 0} color="emerald" />
        <StatCard icon={ClipboardCheck} label="Pending Tests" value={stats.pendingAssessments || 0} color="orange" />
        <StatCard icon={TrendingUp} label="Avg Score" value={`${stats.averageScore || 0}%`} color="sky" />
        <StatCard icon={Award} label="Certificates" value={stats.certificatesEarned || 0} color="navy" />
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Learning progress chart */}
        <div className="dash-card lg:col-span-7">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">Course Completion Progress</h2>
            <Link to="/trainee/enrollments" className="text-xs font-semibold text-indigo-600 hover:underline">
              View all
            </Link>
          </div>
          {data?.progressChart?.length > 0 ? (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.progressChart} margin={{ top: 10, right: 16, left: -12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="course" tick={{ fontSize: 11, fill: '#64748b' }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#64748b' }} unit="%" />
                  <Tooltip
                    labelFormatter={(_, payload) => payload?.[0]?.payload?.fullTitle || ''}
                    formatter={(v) => [`${v}%`, 'Completion']}
                  />
                  <Bar dataKey="completion" fill="#3aa17e" radius={[8, 8, 0, 0]} maxBarSize={90} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="flex h-56 flex-col items-center justify-center rounded-xl bg-slate-50 text-center text-sm text-slate-500">
              <p>Enroll in a course to start tracking progress here.</p>
              <Link to="/trainee/marketplace" className="btn-primary mt-3 !py-2">
                Browse Marketplace
              </Link>
            </div>
          )}
        </div>

        {/* Upcoming Deadlines */}
        <div className="dash-card lg:col-span-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
              <CalendarClock className="h-5 w-5 text-[#f58a1f]" /> Upcoming Deadlines
              {data?.upcomingDeadlines?.length > 0 && (
                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-600">
                  {data.upcomingDeadlines.length}
                </span>
              )}
            </h2>
            <Link to="/trainee/assessments" className="text-xs font-semibold text-indigo-600 hover:underline">
              All tests
            </Link>
          </div>
          <div className="max-h-[290px] space-y-2.5 overflow-y-auto pr-1">
            {data?.upcomingDeadlines?.length > 0 ? (
              data.upcomingDeadlines.map((a) => {
                const due = new Date(a.deadline);
                const daysLeft = Math.ceil((due.getTime() - Date.now()) / 86400000);
                const target = a.isEnrolled || !a.courseId ? '/trainee/assessments' : `/trainee/courses/${a.courseId}`;
                return (
                  <Link
                    key={`${a.kind}-${a._id}`}
                    to={target}
                    className="block rounded-xl border border-slate-100 bg-slate-50 p-3.5 transition hover:border-indigo-200 hover:bg-indigo-50/40"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-sm font-bold text-slate-900">{a.title}</span>
                      <div className="flex shrink-0 items-center gap-1.5">
                        {a.isSubmitted ? (
                          <Badge tone="emerald">Done</Badge>
                        ) : a.isEnrolled ? (
                          <Badge tone="indigo">Enrolled</Badge>
                        ) : (
                          <Badge tone="slate">Enroll</Badge>
                        )}
                        <Badge tone="orange">{a.kind}</Badge>
                      </div>
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      {a.course?.title} • Due {due.toLocaleDateString()}
                      {daysLeft >= 0 ? ` (${daysLeft}d left)` : ' (Overdue)'}
                    </p>
                  </Link>
                );
              })
            ) : (
              <p className="rounded-xl bg-slate-50 p-6 text-center text-sm text-slate-500">
                No upcoming deadlines right now!
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Recommended Courses */}
      <div>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900">Recommended For You</h2>
          <Link to="/trainee/marketplace" className="text-xs font-semibold text-indigo-600 hover:underline">
            Training Marketplace
          </Link>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {(data?.recommendedCourses?.length > 0 ? data.recommendedCourses : data?.recentCourses || []).map(
            (c) => (
              <Link
                key={c._id}
                to={`/trainee/courses/${c._id}`}
                className="dash-card flex flex-col justify-between transition hover:-translate-y-0.5 hover:border-indigo-200"
              >
                <div>
                  <Badge tone="indigo">{c.category}</Badge>
                  <h3 className="mt-2.5 text-sm font-bold text-slate-900">{c.title}</h3>
                  <p className="mt-1 text-xs text-slate-500">{c.trainer?.fullName}</p>
                </div>
                <div className="mt-4 flex items-center justify-between text-xs font-semibold text-slate-600">
                  <span>{c.difficulty}</span>
                  <span className="text-[#2f9e73]">{c.duration} →</span>
                </div>
              </Link>
            )
          )}
        </div>
      </div>
    </div>
  );
}
