import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertTriangle,
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  TrendingUp,
} from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { Badge, LoadingState, PageHeader, StatCard } from '../../components/UIPrimitives';

export default function TraineePerformancePage() {
  const toast = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await api.get('/assessments/trainee/performance');
        setData(res.data);
      } catch (err) {
        toast.error(getErrorMessage(err));
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  if (loading) return <LoadingState label="Analyzing your performance..." />;

  const summary = data?.summary || {};
  const courseProgress = data?.courseProgress || [];
  const submissions = data?.submissions || [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Performance Analytics"
        description="Live score trends, subject-wise mastery, course completion, strengths, and assessment history from Supabase."
        actions={
          summary.pendingTests > 0 && (
            <Link to="/trainee/assessments" className="btn-orange !py-2 !px-4 text-xs">
              Take Pending Test ({summary.pendingTests}) <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          )
        }
      />

      {/* Top KPI strip */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          icon={TrendingUp}
          label="Avg Score"
          value={`${summary.averageScore ?? 0}%`}
          color="indigo"
        />
        <StatCard
          icon={ClipboardCheck}
          label="Tests Completed"
          value={summary.testsCompleted ?? submissions.length}
          color="emerald"
        />
        <StatCard
          icon={BookOpen}
          label="Course Completion"
          value={`${summary.avgCompletion ?? 0}%`}
          color="sky"
        />
        <StatCard
          icon={Award}
          label="Certificates Earned"
          value={summary.certificatesEarned ?? 0}
          color="orange"
        />
      </div>

      {/* Charts */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="dash-card">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">Assessment Score Trend</h2>
            <Badge tone="indigo">{data?.trendData?.length || 0} attempt(s)</Badge>
          </div>
          {data?.trendData?.length > 0 ? (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={data.trendData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                  <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 11 }} />
                  <Tooltip
                    labelFormatter={(_, payload) => payload?.[0]?.payload?.title || ''}
                    formatter={(v) => [`${v}%`, 'Score']}
                  />
                  <Line type="monotone" dataKey="score" stroke="#4f46e5" strokeWidth={3} dot={{ r: 6 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="py-16 text-center text-sm text-slate-400">Complete assessments to see score trends.</p>
          )}
        </div>

        <div className="dash-card">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">Subject-Wise Performance</h2>
            <Badge tone="emerald">Pass Rate: {summary.passRate ?? 0}%</Badge>
          </div>
          {data?.subjectPerformance?.length > 0 ? (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.subjectPerformance}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="subject" tick={{ fontSize: 11 }} />
                  <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 11 }} />
                  <Tooltip formatter={(v) => [`${v}%`, 'Avg Score']} />
                  <Bar dataKey="averageScore" fill="#3aa17e" radius={[8, 8, 0, 0]} maxBarSize={90} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="py-16 text-center text-sm text-slate-400">No subject metrics yet.</p>
          )}
        </div>
      </div>

      {/* Course Completion Breakdown */}
      <div className="dash-card">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900">Enrolled Course Completion</h2>
          <Link to="/trainee/enrollments" className="text-xs font-semibold text-indigo-600 hover:underline">
            View My Courses
          </Link>
        </div>
        {courseProgress.length === 0 ? (
          <p className="py-6 text-center text-sm text-slate-400">Enroll in a course to track progress here.</p>
        ) : (
          <div className="grid gap-4 md:grid-cols-3">
            {courseProgress.map((cp) => (
              <Link
                key={cp.id}
                to={`/trainee/courses/${cp.courseId}`}
                className="rounded-2xl border border-slate-100 bg-slate-50 p-4 transition hover:border-indigo-200 hover:bg-indigo-50/30"
              >
                <div className="flex items-center justify-between gap-2">
                  <Badge tone="indigo">{cp.category}</Badge>
                  <span className="text-sm font-extrabold text-[#2f9e73]">{cp.completionPercentage}%</span>
                </div>
                <p className="mt-2 line-clamp-1 text-sm font-bold text-slate-900">{cp.title}</p>
                <div className="mt-2.5 h-2 overflow-hidden rounded-full bg-slate-200">
                  <div
                    className="h-full rounded-full bg-[#3aa17e] transition-all"
                    style={{ width: `${cp.completionPercentage}%` }}
                  />
                </div>
                <p className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold capitalize text-slate-500">
                  {cp.completionPercentage >= 100 && <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />}
                  {cp.status}
                </p>
              </Link>
            ))}
          </div>
        )}
      </div>

      {/* Strengths & Focus Areas */}
      <div className="grid gap-6 md:grid-cols-2">
        <div className="dash-card">
          <h3 className="flex items-center gap-2 text-base font-bold text-emerald-700">
            <TrendingUp className="h-5 w-5" /> Strengths
          </h3>
          <div className="mt-3 space-y-2">
            {data?.strengths?.length > 0 ? (
              data.strengths.map((s) => (
                <div key={s.subject} className="flex items-center justify-between rounded-xl bg-emerald-50 px-4 py-2.5 text-sm">
                  <span className="font-semibold text-emerald-900">
                    {s.subject} <span className="text-xs font-normal text-emerald-700">({s.attempts} attempt{s.attempts > 1 ? 's' : ''})</span>
                  </span>
                  <Badge tone="emerald">{s.averageScore}% avg</Badge>
                </div>
              ))
            ) : (
              <p className="text-sm text-slate-500">Score 70%+ in a subject to highlight strengths here.</p>
            )}
          </div>
        </div>
        <div className="dash-card">
          <h3 className="flex items-center gap-2 text-base font-bold text-amber-700">
            <AlertTriangle className="h-5 w-5" /> Focus Areas
          </h3>
          <div className="mt-3 space-y-2">
            {data?.weaknesses?.length > 0 ? (
              data.weaknesses.map((w) => (
                <div key={w.subject} className="flex items-center justify-between rounded-xl bg-amber-50 px-4 py-2.5 text-sm">
                  <span className="font-semibold text-amber-900">{w.subject}</span>
                  <Badge tone="orange">{w.averageScore}% avg</Badge>
                </div>
              ))
            ) : (
              <p className="text-sm text-slate-500">Great work — no weak subjects detected!</p>
            )}
          </div>
        </div>
      </div>

      {/* Submission table */}
      <div className="dash-card overflow-x-auto">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-base font-bold text-slate-900">Assessment History</h3>
          <Link to="/trainee/assessments" className="text-xs font-semibold text-indigo-600 hover:underline">
            Open Assessments
          </Link>
        </div>
        <table className="w-full min-w-[650px] text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
              <th className="py-2.5">Assessment</th>
              <th className="py-2.5">Subject</th>
              <th className="py-2.5">Marks</th>
              <th className="py-2.5">Percentage</th>
              <th className="py-2.5">Date</th>
              <th className="py-2.5">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {submissions.map((s) => (
              <tr key={s._id}>
                <td className="py-3 font-semibold text-slate-900">{s.assessment?.title}</td>
                <td className="py-3 text-slate-600">{s.assessment?.subject}</td>
                <td className="py-3 text-slate-700">
                  {s.obtainedMarks}/{s.totalMarks}
                </td>
                <td className="py-3 font-bold text-slate-900">{s.percentage}%</td>
                <td className="py-3 text-xs text-slate-500">
                  {s.submittedAt ? new Date(s.submittedAt).toLocaleDateString() : '—'}
                </td>
                <td className="py-3">
                  <Badge tone={s.passed ? 'emerald' : 'rose'}>{s.passed ? 'Passed' : 'Retry'}</Badge>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {submissions.length === 0 && (
          <p className="py-8 text-center text-sm text-slate-500">
            No completed assessments yet. Complete a test to populate your history.
          </p>
        )}
      </div>
    </div>
  );
}
