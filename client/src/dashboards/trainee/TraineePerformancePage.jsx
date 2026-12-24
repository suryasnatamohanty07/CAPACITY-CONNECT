import React, { useEffect, useState } from 'react';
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
import { AlertTriangle, TrendingUp } from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { Badge, LoadingState, PageHeader } from '../../components/UIPrimitives';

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

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Performance Analytics"
        description="Track score trends, subject-wise mastery, strengths, and areas to improve."
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="dash-card">
          <h2 className="mb-4 text-base font-bold text-slate-900">Assessment Score Trend</h2>
          {data?.trendData?.length > 0 ? (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={data.trendData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                  <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Line type="monotone" dataKey="score" stroke="#4f46e5" strokeWidth={3} dot={{ r: 5 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="py-16 text-center text-sm text-slate-400">Complete assessments to see score trends.</p>
          )}
        </div>

        <div className="dash-card">
          <h2 className="mb-4 text-base font-bold text-slate-900">Subject-Wise Performance</h2>
          {data?.subjectPerformance?.length > 0 ? (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.subjectPerformance}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="subject" tick={{ fontSize: 11 }} />
                  <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="averageScore" fill="#3aa17e" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="py-16 text-center text-sm text-slate-400">No subject metrics yet.</p>
          )}
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <div className="dash-card">
          <h3 className="flex items-center gap-2 text-base font-bold text-emerald-700">
            <TrendingUp className="h-5 w-5" /> Strengths
          </h3>
          <div className="mt-3 space-y-2">
            {data?.strengths?.length > 0 ? (
              data.strengths.map((s) => (
                <div key={s.subject} className="flex items-center justify-between rounded-xl bg-emerald-50 px-4 py-2.5 text-sm">
                  <span className="font-semibold text-emerald-900">{s.subject}</span>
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
        <h3 className="mb-3 text-base font-bold text-slate-900">Assessment History</h3>
        <table className="w-full min-w-[600px] text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
              <th className="py-2.5">Assessment</th>
              <th className="py-2.5">Subject</th>
              <th className="py-2.5">Marks</th>
              <th className="py-2.5">Percentage</th>
              <th className="py-2.5">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {(data?.submissions || []).map((s) => (
              <tr key={s._id}>
                <td className="py-3 font-semibold text-slate-900">{s.assessment?.title}</td>
                <td className="py-3 text-slate-600">{s.assessment?.subject}</td>
                <td className="py-3 text-slate-700">
                  {s.obtainedMarks}/{s.totalMarks}
                </td>
                <td className="py-3 font-bold text-slate-900">{s.percentage}%</td>
                <td className="py-3">
                  <Badge tone={s.passed ? 'emerald' : 'rose'}>{s.passed ? 'Passed' : 'Retry'}</Badge>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
