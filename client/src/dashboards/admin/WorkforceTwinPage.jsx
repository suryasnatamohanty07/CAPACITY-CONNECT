import React, { useEffect, useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend, CartesianGrid } from 'recharts';
import { BrainCircuit, Building2, Info, ShieldCheck, TrendingUp } from 'lucide-react';
import { supabase } from '../../services/supabaseClient';
import { Badge, LoadingState, PageHeader } from '../../components/UIPrimitives';

export default function WorkforceTwinPage() {
  const [snapshots, setSnapshots] = useState([]);
  const [deptFilter, setDeptFilter] = useState('All');
  const [typeFilter, setTypeFilter] = useState('all'); // all | measured | projected
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      const { data } = await supabase.from('workforce_snapshots').select('*').order('department_name');
      setSnapshots(data || []);
      setLoading(false);
    };
    load();
  }, []);

  const depts = ['All', ...Array.from(new Set(snapshots.map((s) => s.department_name)))];
  const filtered = snapshots.filter((s) =>
    (deptFilter === 'All' || s.department_name === deptFilter) &&
    (typeFilter === 'all' || s.data_type === typeFilter),
  );

  const measured = filtered.filter((s) => s.data_type === 'measured');
  const totalHeadcount = measured.reduce((a, b) => a + b.headcount, 0);
  const totalVerified = measured.reduce((a, b) => a + b.verified_skills_count, 0);
  const avgCoverage = measured.length ? Math.round(measured.reduce((a, b) => a + b.skill_coverage_pct, 0) / measured.length) : 0;
  const totalGaps = measured.reduce((a, b) => a + b.critical_gaps_count, 0);

  const chartData = Array.from(new Set(snapshots.map((s) => s.department_name))).map((dept) => {
    const m = snapshots.find((s) => s.department_name === dept && s.data_type === 'measured');
    const p = snapshots.find((s) => s.department_name === dept && s.data_type === 'projected');
    return {
      department: dept.split(' ')[0],
      fullName: dept,
      measuredReadiness: m?.readiness_score || 0,
      projectedReadiness: p?.readiness_score || m?.readiness_score || 0,
      measuredCoverage: m?.skill_coverage_pct || 0,
    };
  });

  const weakest = [...measured].sort((a, b) => a.readiness_score - b.readiness_score)[0];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Workforce Intelligence Twin"
        subtitle="Dynamic representation of organizational capabilities separating measured baseline snapshots from simulated Q+1 projections."
      />

      <div className="flex items-start gap-2 rounded-2xl border border-indigo-200 bg-indigo-50 px-4 py-3 text-xs text-indigo-900">
        <Info className="mt-0.5 h-4 w-4 shrink-0" />
        <span><strong>Measured vs Projected:</strong> Rows labeled <Badge tone="emerald">measured</Badge> reflect baseline recorded assessments; <Badge tone="orange">projected</Badge> rows represent simulated target outcomes (demo seed dataset flagged).</span>
      </div>

      <div className="flex flex-wrap gap-2">
        <select value={deptFilter} onChange={(e) => setDeptFilter(e.target.value)} className="dash-input w-auto">
          {depts.map((d) => <option key={d}>{d}</option>)}
        </select>
        <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className="dash-input w-auto">
          <option value="all">Measured & Projected</option>
          <option value="measured">Measured Only</option>
          <option value="projected">Projected Only</option>
        </select>
      </div>

      {loading ? <LoadingState /> : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="dash-card"><p className="text-xs font-bold uppercase text-slate-500">Workforce Headcount</p><p className="mt-1 text-3xl font-extrabold text-slate-900">{totalHeadcount}</p><p className="text-[11px] text-slate-400">Measured baseline</p></div>
            <div className="dash-card"><p className="text-xs font-bold uppercase text-slate-500">Verified Skills</p><p className="mt-1 text-3xl font-extrabold text-emerald-600">{totalVerified}</p><p className="text-[11px] text-slate-400">Evidence-backed</p></div>
            <div className="dash-card"><p className="text-xs font-bold uppercase text-slate-500">Avg Skill Coverage</p><p className="mt-1 text-3xl font-extrabold text-indigo-600">{avgCoverage}%</p><p className="text-[11px] text-slate-400">Across filtered depts</p></div>
            <div className="dash-card"><p className="text-xs font-bold uppercase text-slate-500">Critical Skill Gaps</p><p className="mt-1 text-3xl font-extrabold text-rose-600">{totalGaps}</p><p className="text-[11px] text-slate-400">Immediate training priority</p></div>
          </div>

          <div className="grid gap-5 lg:grid-cols-3">
            <div className="dash-card lg:col-span-2">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-base font-bold text-slate-900">Department Readiness: Measured vs Projected</h2>
                <Badge tone="sky">Recharts Live View</Badge>
              </div>
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="department" tick={{ fontSize: 12 }} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="measuredReadiness" name="Measured Readiness" fill="#1e3a8a" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="projectedReadiness" name="Projected Target" fill="#14b8a6" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="dash-card space-y-3">
              <div className="flex items-center gap-2">
                <BrainCircuit className="h-5 w-5 text-indigo-600" />
                <h2 className="text-base font-bold text-slate-900">Intelligence Summary</h2>
              </div>
              {weakest ? (
                <div className="rounded-xl bg-rose-50 p-3 text-xs text-rose-900">
                  <p className="font-bold"><Building2 className="mr-1 inline h-3.5 w-3.5" /> Priority Focus: {weakest.department_name}</p>
                  <p className="mt-1">Readiness score sits at {weakest.readiness_score}/100 with {weakest.critical_gaps_count} critical gap(s). Recommended action: assign targeted labs in Cloud & AI security.</p>
                </div>
              ) : (
                <p className="text-xs text-slate-500">Select measured filter to evaluate baseline priority.</p>
              )}
              <div className="rounded-xl bg-emerald-50 p-3 text-xs text-emerald-900">
                <p className="font-bold"><ShieldCheck className="mr-1 inline h-3.5 w-3.5" /> Verified Coverage Trend</p>
                <p className="mt-1">Measured workforce snapshots show {totalVerified} verified competencies across {measured.length} active units.</p>
              </div>
              <div className="rounded-xl bg-amber-50 p-3 text-xs text-amber-900">
                <p className="font-bold"><TrendingUp className="mr-1 inline h-3.5 w-3.5" /> Projection Note</p>
                <p className="mt-1">Projected figures assume completion of scheduled cohorts and are simulations, not guaranteed outcomes.</p>
              </div>
            </div>
          </div>

          <div className="dash-card overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-100 text-[11px] uppercase text-slate-500">
                  <th className="py-2 pr-3">Department</th>
                  <th className="py-2 pr-3">Type</th>
                  <th className="py-2 pr-3">Headcount</th>
                  <th className="py-2 pr-3">Verified Skills</th>
                  <th className="py-2 pr-3">Coverage</th>
                  <th className="py-2 pr-3">Completion</th>
                  <th className="py-2">Readiness</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((s) => (
                  <tr key={s.id}>
                    <td className="py-2.5 pr-3 font-bold text-slate-900">{s.department_name}</td>
                    <td className="py-2.5 pr-3"><Badge tone={s.data_type === 'measured' ? 'emerald' : 'orange'}>{s.data_type}</Badge></td>
                    <td className="py-2.5 pr-3">{s.headcount}</td>
                    <td className="py-2.5 pr-3">{s.verified_skills_count}</td>
                    <td className="py-2.5 pr-3">{s.skill_coverage_pct}%</td>
                    <td className="py-2.5 pr-3">{s.training_completion_pct}%</td>
                    <td className="py-2.5 font-bold text-indigo-700">{s.readiness_score}/100</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
