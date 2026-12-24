import React, { useEffect, useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend, CartesianGrid } from 'recharts';
import { Info, Plus, Sliders } from 'lucide-react';
import { supabase } from '../../services/supabaseClient';
import { recordAudit } from '../../services/aiService';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { Badge, LoadingState, Modal, PageHeader } from '../../components/UIPrimitives';

export default function WorkforceScenarioPage() {
  const { user } = useAuth();
  const toast = useToast();
  const [scenarios, setScenarios] = useState([]);
  const [assumptions, setAssumptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    title: '',
    scenario_type: 'New Technology Adoption',
    department_name: 'Platform Engineering',
    planning_months: 12,
    headcount_change: 5,
    attrition_rate_pct: 6,
    future_skills: 'Python, RAG, Cloud Security',
    current_readiness_pct: 65,
    projected_demand_pct: 88,
  });

  const load = async () => {
    setLoading(true);
    const [{ data: sc }, { data: sa }] = await Promise.all([
      supabase.from('workforce_scenarios').select('*').order('created_at', { ascending: false }),
      supabase.from('scenario_assumptions').select('*'),
    ]);
    setScenarios(sc || []);
    setAssumptions(sa || []);
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const createScenario = async (e) => {
    e.preventDefault();
    const { data: sess } = await supabase.auth.getSession();
    if (!sess?.session) return toast.info('Sign in with a verified Admin Supabase Auth account to persist new scenarios.');
    const gap = Math.max(0, Number(form.projected_demand_pct) - Number(form.current_readiness_pct));
    const estHours = Math.round((gap * 24) + (Number(form.headcount_change) * 120));
    const estBudget = estHours * 220;

    const { data: created, error } = await supabase.from('workforce_scenarios').insert({
      created_by: user?._id || user?.id,
      title: form.title,
      scenario_type: form.scenario_type,
      department_name: form.department_name,
      planning_months: Number(form.planning_months),
      headcount_change: Number(form.headcount_change),
      attrition_rate_pct: Number(form.attrition_rate_pct),
      future_skills: form.future_skills.split(',').map((s) => s.trim()).filter(Boolean),
      current_readiness_pct: Number(form.current_readiness_pct),
      projected_demand_pct: Number(form.projected_demand_pct),
      estimated_training_hours: estHours,
      estimated_budget_inr: estBudget,
      ai_summary: `Simulated ${form.scenario_type}: bridges ${gap} readiness points across ${form.planning_months} months.`,
    }).select().single();
    if (error) return toast.error(error.message);

    if (created) {
      await supabase.from('scenario_assumptions').insert([
        { scenario_id: created.id, assumption_key: 'Training cost rate', assumption_value: 'INR 220 / learner-hour', confidence_level: 'Simulated Estimate' },
      ]);
      await recordAudit(user, 'SCENARIO_CREATED', 'workforce_scenarios', created.id, { title: form.title });
    }
    toast.success('Workforce scenario simulated and saved!');
    setOpen(false);
    load();
  };

  const chartData = scenarios.map((s) => ({
    name: s.title.slice(0, 18),
    current: s.current_readiness_pct,
    projected: s.projected_demand_pct,
  }));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Workforce Scenario Planning"
        subtitle="Simulate hiring expansions, new technology rollouts, attrition, and upskilling budgets before committing resources."
        actions={<button type="button" onClick={() => setOpen(true)} className="btn-primary"><Plus className="h-4 w-4" /> New Scenario</button>}
      />

      <div className="flex items-start gap-2 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
        <Info className="mt-0.5 h-4 w-4 shrink-0" />
        <span><strong>Simulation Disclaimer:</strong> All scenario projections, training hours, and budget figures are modeled assumptions and <strong>not confirmed forecasts</strong>.</span>
      </div>

      {loading ? <LoadingState /> : (
        <>
          <div className="dash-card">
            <h2 className="mb-3 text-base font-bold text-slate-900">Current Readiness vs Projected Skill Demand</h2>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="current" name="Current Readiness %" fill="#1e3a8a" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="projected" name="Projected Demand %" fill="#f58a1f" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            {scenarios.map((s) => {
              const sAssump = assumptions.filter((a) => a.scenario_id === s.id);
              const gap = Math.max(0, s.projected_demand_pct - s.current_readiness_pct);
              return (
                <div key={s.id} className="dash-card space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap gap-1.5">
                        <Badge tone="indigo">{s.scenario_type}</Badge>
                        {s.is_demo && <Badge tone="slate">Demo Simulation</Badge>}
                      </div>
                      <h3 className="mt-2 text-lg font-bold text-slate-900">{s.title}</h3>
                      <p className="text-xs text-slate-500">{s.department_name} • {s.planning_months} mo horizon • {s.headcount_change >= 0 ? `+${s.headcount_change}` : s.headcount_change} headcount</p>
                    </div>
                    <Sliders className="h-5 w-5 shrink-0 text-indigo-500" />
                  </div>
                  <p className="text-xs text-slate-600">{s.ai_summary}</p>
                  <div className="grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-3 text-center text-xs">
                    <div><p className="text-slate-500">Gap</p><p className="text-base font-extrabold text-rose-600">{gap} pts</p></div>
                    <div><p className="text-slate-500">Est. Hours</p><p className="text-base font-extrabold text-indigo-700">{s.estimated_training_hours}</p></div>
                    <div><p className="text-slate-500">Est. Budget</p><p className="text-base font-extrabold text-teal-700">₹{Number(s.estimated_budget_inr).toLocaleString()}</p></div>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {(s.future_skills || []).map((sk) => <Badge key={sk} tone="sky">{sk}</Badge>)}
                  </div>
                  {sAssump.length > 0 && (
                    <div className="border-t border-slate-100 pt-2 text-[11px] text-slate-500">
                      <p className="font-bold text-slate-600">Documented Assumptions:</p>
                      {sAssump.map((a) => (
                        <p key={a.id}>• {a.assumption_key}: <strong>{a.assumption_value}</strong> ({a.confidence_level})</p>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title="Create Workforce Simulation Scenario">
        <form onSubmit={createScenario} className="space-y-3">
          <div><label className="dash-label">Scenario Title</label><input required className="dash-input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Cloud Migration Wave 2" /></div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div><label className="dash-label">Scenario Type</label><select className="dash-input" value={form.scenario_type} onChange={(e) => setForm({ ...form, scenario_type: e.target.value })}><option>New Technology Adoption</option><option>Department Expansion</option><option>Employee Attrition</option><option>AI Demand Surge</option></select></div>
            <div><label className="dash-label">Department</label><input className="dash-input" value={form.department_name} onChange={(e) => setForm({ ...form, department_name: e.target.value })} /></div>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <div><label className="dash-label">Months</label><input type="number" className="dash-input" value={form.planning_months} onChange={(e) => setForm({ ...form, planning_months: e.target.value })} /></div>
            <div><label className="dash-label">Headcount Δ</label><input type="number" className="dash-input" value={form.headcount_change} onChange={(e) => setForm({ ...form, headcount_change: e.target.value })} /></div>
            <div><label className="dash-label">Attrition %</label><input type="number" className="dash-input" value={form.attrition_rate_pct} onChange={(e) => setForm({ ...form, attrition_rate_pct: e.target.value })} /></div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div><label className="dash-label">Current Readiness %</label><input type="number" min={0} max={100} className="dash-input" value={form.current_readiness_pct} onChange={(e) => setForm({ ...form, current_readiness_pct: e.target.value })} /></div>
            <div><label className="dash-label">Projected Demand %</label><input type="number" min={0} max={100} className="dash-input" value={form.projected_demand_pct} onChange={(e) => setForm({ ...form, projected_demand_pct: e.target.value })} /></div>
          </div>
          <div><label className="dash-label">Future Skills (comma-separated)</label><input className="dash-input" value={form.future_skills} onChange={(e) => setForm({ ...form, future_skills: e.target.value })} /></div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setOpen(false)} className="btn-secondary">Cancel</button>
            <button type="submit" className="btn-primary">Simulate & Save</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
