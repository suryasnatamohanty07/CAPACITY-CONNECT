import React, { useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { DollarSign, Info, TrendingUp, Users } from 'lucide-react';
import { supabase } from '../../services/supabaseClient';
import { Badge, LoadingState, PageHeader, StatCard } from '../../components/UIPrimitives';

const COLORS = ['#4f46e5', '#3aa17e', '#f58a1f', '#4f8fc9'];

export default function AdminROIPage() {
  const [costs, setCosts] = useState([]);
  const [benefits, setBenefits] = useState([]);
  const [courses, setCourses] = useState([]);
  const [selectedId, setSelectedId] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const [{ data: cData }, { data: bData }, { data: crData }] = await Promise.all([
          supabase.from('training_costs').select('*'),
          supabase.from('training_benefits').select('*'),
          supabase.from('courses').select('id, title'),
        ]);
        setCosts(cData || []);
        setBenefits(bData || []);
        setCourses(crData || []);
        if (cData && cData.length > 0) setSelectedId(cData[0].course_id);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  if (loading) return <LoadingState label="Calculating Training ROI..." />;

  const cMap = Object.fromEntries(courses.map((c) => [c.id, c.title]));
  const selected = costs.find((c) => c.course_id === selectedId) || costs[0];
  const selBenefits = benefits.filter((b) => b.course_id === selected?.course_id);

  const totalCost = selected
    ? Number(selected.trainer_expense) + Number(selected.material_expense) + Number(selected.infrastructure_expense) + Number(selected.other_expense)
    : 0;
  const costPerTrainee = selected && selected.trainee_count ? Math.round(totalCost / selected.trainee_count) : 0;
  const scoreLift = selected ? Number(selected.post_avg_score) - Number(selected.pre_avg_score) : 0;

  const verifiedBenefits = selBenefits.filter((b) => b.benefit_type === 'verified').reduce((s, b) => s + Number(b.amount), 0);
  const estimatedBenefits = selBenefits.filter((b) => b.benefit_type === 'estimated').reduce((s, b) => s + Number(b.amount), 0);
  const verifiedROI = totalCost > 0 ? Math.round(((verifiedBenefits - totalCost) / totalCost) * 100) : 0;

  const pieData = selected
    ? [
        { name: 'Trainer', value: Number(selected.trainer_expense) },
        { name: 'Materials', value: Number(selected.material_expense) },
        { name: 'Infrastructure', value: Number(selected.infrastructure_expense) },
        { name: 'Other', value: Number(selected.other_expense) },
      ]
    : [];

  const comparison = costs.map((c) => {
    const tc = Number(c.trainer_expense) + Number(c.material_expense) + Number(c.infrastructure_expense) + Number(c.other_expense);
    const vb = benefits.filter((b) => b.course_id === c.course_id && b.benefit_type === 'verified').reduce((s, b) => s + Number(b.amount), 0);
    return {
      course: (cMap[c.course_id] || 'Course').slice(0, 14),
      lift: Number(c.post_avg_score) - Number(c.pre_avg_score),
      cost: tc,
      verifiedROI: tc > 0 ? Math.round(((vb - tc) / tc) * 100) : 0,
    };
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Training ROI Analytics"
        description="Measure cost per trainee, learning improvement lift, and ROI strictly separating verified vs estimated benefits."
      />

      <div className="flex items-start gap-2.5 rounded-2xl border border-sky-200 bg-sky-50 px-4 py-3 text-xs font-medium text-sky-900">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-sky-600" />
        <span>
          <strong>Financial Transparency:</strong> ROI calculations above use <strong>verified monetary benefits only</strong>. Estimated benefits are displayed separately and never mixed into verified ROI figures.
        </span>
      </div>

      <div className="dash-card max-w-md">
        <label className="dash-label">Select Training Program</label>
        <select value={selectedId} onChange={(e) => setSelectedId(e.target.value)} className="dash-input">
          {costs.map((c) => <option key={c.course_id} value={c.course_id}>{cMap[c.course_id] || c.course_id}</option>)}
        </select>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={DollarSign} label="Total Program Cost" value={`$${totalCost.toLocaleString()}`} color="navy" />
        <StatCard icon={Users} label="Cost / Trainee" value={`$${costPerTrainee.toLocaleString()}`} sub={`${selected?.trainee_count || 0} trainees`} color="sky" />
        <StatCard icon={TrendingUp} label="Learning Lift" value={`+${scoreLift}%`} sub={`${selected?.pre_avg_score}% → ${selected?.post_avg_score}%`} color="emerald" />
        <StatCard icon={DollarSign} label="Verified ROI" value={`${verifiedROI}%`} sub={`Verified: $${verifiedBenefits.toLocaleString()}`} color={verifiedROI >= 0 ? 'emerald' : 'orange'} />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="dash-card">
          <h2 className="mb-4 text-base font-bold text-slate-900">Cost Distribution</h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={pieData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={85} label>
                  {pieData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Pie>
                <Tooltip formatter={(v) => `$${v.toLocaleString()}`} />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="dash-card">
          <h2 className="mb-4 text-base font-bold text-slate-900">Cross-Course Score Lift (%)</h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={comparison}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="course" tick={{ fontSize: 11 }} />
                <YAxis unit="%" tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="lift" name="Score Lift %" fill="#3aa17e" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Benefits ledger */}
      <div className="dash-card">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-bold text-slate-900">Monetary Benefits Breakdown</h2>
          <div className="flex gap-2">
            <Badge tone="emerald">Verified: ${verifiedBenefits.toLocaleString()}</Badge>
            <Badge tone="orange">Estimated: ${estimatedBenefits.toLocaleString()}</Badge>
          </div>
        </div>
        <div className="space-y-2">
          {selBenefits.length === 0 ? (
            <p className="text-sm text-slate-500">No monetary benefits logged for this program yet.</p>
          ) : (
            selBenefits.map((b) => (
              <div key={b.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 px-4 py-3 text-sm">
                <div>
                  <p className="font-bold text-slate-900">{b.benefit_label}</p>
                  <p className="text-xs text-slate-500">{b.notes}</p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge tone={b.benefit_type === 'verified' ? 'emerald' : 'orange'} className="uppercase">{b.benefit_type}</Badge>
                  <strong className="text-slate-900">${Number(b.amount).toLocaleString()}</strong>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
