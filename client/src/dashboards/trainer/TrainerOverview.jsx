import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen,
  CalendarClock,
  CheckCircle2,
  FileQuestion,
  TrendingUp,
  Users,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import api, { getErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { Badge, LoadingState, StatCard } from '../../components/UIPrimitives';

export default function TrainerOverview() {
  const { user } = useAuth();
  const toast = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await api.get('/assessments/trainer/overview');
        setData(res.data);
      } catch (err) {
        toast.error(getErrorMessage(err));
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  if (loading) return <LoadingState label="Loading trainer workspace..." />;
  const stats = data?.stats || {};

  return (
    <div className="space-y-6">
      <div className="bg-chalk-grid flex flex-col justify-between gap-4 rounded-3xl p-6 text-white shadow-card sm:flex-row sm:items-center sm:p-8">
        <div>
          <span className="inline-block rounded-full bg-[#f58a1f]/25 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#f9b932]">
            Trainer Studio
          </span>
          <h1 className="font-display-bold mt-2 text-2xl uppercase sm:text-3xl">
            Hello, <span className="text-[#fff1ce]">{user?.fullName}</span>
          </h1>
          <p className="mt-1 text-sm text-slate-300">
            Manage courses, publish MCQ tests & questionnaires, upload training decks, and mentor learners.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Link to="/trainer/manage-courses" className="btn-orange !py-2.5 !px-5 text-xs">
            + Create Course
          </Link>
          <Link to="/trainer/upload" className="btn-emerald !py-2.5 !px-5 text-xs">
            + Upload Content
          </Link>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <StatCard icon={BookOpen} label="My Courses" value={stats.totalCourses || 0} color="indigo" />
        <StatCard icon={Users} label="Enrolled Trainees" value={stats.totalEnrolledTrainees || 0} color="emerald" />
        <StatCard icon={FileQuestion} label="Active Surveys" value={stats.activeQuestionnaires || 0} color="orange" />
        <StatCard icon={CheckCircle2} label="Submissions" value={stats.completedAssessments || 0} color="sky" />
        <StatCard icon={TrendingUp} label="Avg Score" value={`${stats.averagePerformance || 0}%`} color="navy" />
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="dash-card lg:col-span-7">
          <h2 className="mb-4 text-base font-bold text-slate-900">Course Engagement Overview</h2>
          {data?.engagementChart?.length > 0 ? (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.engagementChart}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="course" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip labelFormatter={(_, payload) => payload?.[0]?.payload?.fullTitle || ''} />
                  <Legend />
                  <Bar dataKey="enrolled" name="Trainees" fill="#4f46e5" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="completion" name="Avg Completion %" fill="#3aa17e" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="py-16 text-center text-sm text-slate-400">Create a course to view engagement analytics.</p>
          )}
        </div>

        <div className="dash-card lg:col-span-5">
          <h2 className="mb-4 flex items-center gap-2 text-base font-bold text-slate-900">
            <CalendarClock className="h-5 w-5 text-[#f58a1f]" /> Upcoming Deadlines
          </h2>
          <div className="space-y-3">
            {data?.upcomingDeadlines?.length > 0 ? (
              data.upcomingDeadlines.map((a) => (
                <div key={a._id} className="rounded-xl bg-slate-50 p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-slate-900">{a.title}</span>
                    <Badge tone="orange">{a.kind}</Badge>
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    {a.course?.title} • Due {new Date(a.deadline).toLocaleDateString()}
                  </p>
                </div>
              ))
            ) : (
              <p className="rounded-xl bg-slate-50 p-6 text-center text-sm text-slate-500">
                No active upcoming deadlines.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
