import React, { useEffect, useState } from 'react';
import {
  Activity,
  Award,
  BookOpen,
  ClipboardCheck,
  GraduationCap,
  Hourglass,
  Users,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import api, { getErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { LoadingState, PageHeader, StatCard } from '../../components/UIPrimitives';

const PIE_COLORS = ['#3aa17e', '#f58a1f', '#4f8fc9', '#4f46e5'];

export default function AdminOverview({ analyticsOnly = false }) {
  const toast = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await api.get('/admin/analytics');
        setData(res.data);
      } catch (err) {
        toast.error(getErrorMessage(err));
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  if (loading) return <LoadingState label="Aggregating organizational analytics..." />;
  const stats = data?.stats || {};
  const charts = data?.charts || {};

  return (
    <div className="space-y-6">
      {!analyticsOnly ? (
        <div className="bg-chalk-grid flex flex-col justify-between gap-4 rounded-3xl p-6 text-white shadow-card sm:flex-row sm:items-center sm:p-8">
          <div>
            <span className="inline-block rounded-full bg-[#3aa17e]/20 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#5ee3b4]">
              Admin Command Center
            </span>
            <h1 className="font-display-bold mt-2 text-2xl uppercase sm:text-3xl">
              Platform <span className="text-[#fff1ce]">Overview</span>
            </h1>
            <p className="mt-1 text-sm text-slate-300">
              Live database metrics across trainees, trainers, approvals, enrollments, assessments, and certifications.
            </p>
          </div>
          {stats.pendingApprovals > 0 && (
            <div className="rounded-2xl border border-[#f58a1f]/40 bg-[#f58a1f]/20 px-5 py-3 text-center">
              <p className="font-display-bold text-3xl text-[#f9b932]">{stats.pendingApprovals}</p>
              <p className="text-xs font-bold uppercase text-[#fff1ce]">Pending Approvals</p>
            </div>
          )}
        </div>
      ) : (
        <PageHeader
          title="Training Analytics"
          description="Deep-dive visualizations calculated directly from live MongoDB collections."
        />
      )}

      {/* Full KPI grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <StatCard icon={Users} label="Total Users" value={stats.totalUsers || 0} color="navy" />
        <StatCard icon={Users} label="Trainees" value={stats.totalTrainees || 0} color="sky" />
        <StatCard icon={GraduationCap} label="Trainers" value={stats.totalTrainers || 0} color="indigo" />
        <StatCard icon={Hourglass} label="Pending Approvals" value={stats.pendingApprovals || 0} color="orange" />
        <StatCard icon={BookOpen} label="Courses" value={stats.totalCourses || 0} color="emerald" />
        <StatCard icon={Activity} label="Active Enrollments" value={stats.activeEnrollments || 0} color="sky" />
        <StatCard icon={BookOpen} label="Completed Courses" value={stats.completedCourses || 0} color="emerald" />
        <StatCard icon={ClipboardCheck} label="Assessments" value={stats.totalAssessments || 0} color="indigo" />
        <StatCard icon={Award} label="Certificates" value={stats.certificationsIssued || 0} color="orange" />
        <StatCard icon={Activity} label="Participation" value={`${stats.participationRate || 0}%`} color="emerald" />
      </div>

      {/* Charts row 1 */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="dash-card lg:col-span-8">
          <h2 className="mb-4 text-base font-bold text-slate-900">Monthly Enrollment Trends</h2>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={charts.monthlyTrends || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="enrollments" name="Enrollments" stroke="#4f46e5" strokeWidth={3} dot={{ r: 4 }} />
                <Line type="monotone" dataKey="completions" name="Completions" stroke="#3aa17e" strokeWidth={3} dot={{ r: 4 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="dash-card lg:col-span-4">
          <h2 className="mb-4 text-base font-bold text-slate-900">User Distribution by Role</h2>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={charts.userDistribution || []}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  outerRadius={82}
                  innerRadius={48}
                  paddingAngle={4}
                  label
                >
                  {(charts.userDistribution || []).map((_, idx) => (
                    <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Charts row 2 */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="dash-card">
          <h2 className="mb-4 text-base font-bold text-slate-900">Course Popularity</h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.coursePopularity || []} layout="vertical" margin={{ left: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis type="number" tick={{ fontSize: 11 }} />
                <YAxis type="category" dataKey="name" width={110} tick={{ fontSize: 10 }} />
                <Tooltip />
                <Bar dataKey="enrollments" fill="#f58a1f" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="dash-card">
          <h2 className="mb-4 text-base font-bold text-slate-900">Subject Assessment Scores</h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.assessmentPerformance || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="subject" tick={{ fontSize: 10 }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="averageScore" name="Avg %" fill="#3aa17e" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="dash-card">
          <h2 className="mb-4 text-base font-bold text-slate-900">Trainer Activity</h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.trainerActivity || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="trainer" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend />
                <Bar dataKey="courses" name="Courses" fill="#4f46e5" radius={[6, 6, 0, 0]} />
                <Bar dataKey="learners" name="Learners" fill="#4f8fc9" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
