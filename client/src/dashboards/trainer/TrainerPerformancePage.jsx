import React, { useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { Badge, LoadingState, PageHeader } from '../../components/UIPrimitives';

export default function TrainerPerformancePage() {
  const toast = useToast();
  const [rows, setRows] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const { data } = await api.get('/assessments/trainer/overview');
        setRows(data.traineeRows || []);
      } catch (err) {
        toast.error(getErrorMessage(err));
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const filtered = rows.filter(
    (r) =>
      String(r.traineeName || r.trainee?.fullName || '').toLowerCase().includes(search.toLowerCase()) ||
      String(r.courseTitle || r.course?.title || '').toLowerCase().includes(search.toLowerCase()) ||
      String(r.email || r.trainee?.email || '').toLowerCase().includes(search.toLowerCase())
  );

  if (loading) return <LoadingState label="Loading trainee performance..." />;

  return (
    <div>
      <PageHeader
        title="Trainee Participation & Performance"
        description="Monitor enrollment progress, assessment attempts, and average marks across your cohorts."
      />
      <div className="dash-card mb-5">
        <div className="relative max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by trainee or course..."
            className="dash-input pl-9"
          />
        </div>
      </div>

      <div className="dash-card overflow-x-auto">
        <table className="w-full min-w-[700px] text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
              <th className="py-3">Trainee</th>
              <th className="py-3">Course</th>
              <th className="py-3">Completion</th>
              <th className="py-3">Tests Taken</th>
              <th className="py-3">Avg Score</th>
              <th className="py-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.map((r) => (
              <tr key={r.enrollmentId}>
                <td className="py-3">
                  <p className="font-bold text-slate-900">{r.traineeName}</p>
                  <p className="text-xs text-slate-500">{r.email}</p>
                </td>
                <td className="py-3 font-medium text-slate-700">{r.courseTitle}</td>
                <td className="py-3 font-semibold text-[#2f9e73]">{r.completionPercentage}%</td>
                <td className="py-3 text-slate-700">{r.assessmentsTaken}</td>
                <td className="py-3 font-bold text-slate-900">
                  {r.averageScore !== null ? `${r.averageScore}%` : '—'}
                </td>
                <td className="py-3">
                  <Badge tone={r.status === 'completed' ? 'emerald' : 'orange'} className="capitalize">
                    {r.status}
                  </Badge>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {filtered.length === 0 && (
          <p className="py-10 text-center text-sm text-slate-500">No matching trainee records.</p>
        )}
      </div>
    </div>
  );
}
