import React, { useEffect, useState } from 'react';
import { BellRing, CheckCircle2, Plus, ShieldCheck } from 'lucide-react';
import { supabase } from '../../services/supabaseClient';
import { recordAudit } from '../../services/aiService';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { Badge, LoadingState, Modal, PageHeader } from '../../components/UIPrimitives';

const STATUS_TONE = { completed: 'emerald', in_progress: 'sky', pending: 'slate', expiring_soon: 'orange', overdue: 'rose' };

export default function ComplianceCentrePage({ mode = 'admin' }) {
  const { user } = useAuth();
  const toast = useToast();
  const isAdmin = mode === 'admin';

  const [reqs, setReqs] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState({ title: '', category: 'Cybersecurity', department_name: 'Platform Engineering', renewal_months: 12, description: '' });

  const load = async () => {
    setLoading(true);
    const [{ data: r }, { data: a }] = await Promise.all([
      supabase.from('compliance_requirements').select('*').order('due_date'),
      supabase.from('compliance_assignments').select('*').order('expires_at'),
    ]);
    setReqs(r || []);
    setAssignments(a || []);
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const createReq = async (e) => {
    e.preventDefault();
    const { data: sess } = await supabase.auth.getSession();
    if (!sess?.session) return toast.info('Sign in with a verified Admin account to create mandatory compliance rules.');
    const { data, error } = await supabase.from('compliance_requirements').insert({ ...form, renewal_months: Number(form.renewal_months), is_mandatory: true }).select().single();
    if (error) return toast.error(error.message);
    await recordAudit(user, 'COMPLIANCE_RULE_CREATED', 'compliance_requirements', data?.id, { title: form.title });
    toast.success('Mandatory compliance rule created!');
    setCreateOpen(false);
    load();
  };

  const sendReminder = async (a) => {
    const { data: sess } = await supabase.auth.getSession();
    if (!sess?.session) return toast.info('Sign in with a verified Admin account to send renewal reminders.');
    const { error } = await supabase.from('compliance_assignments').update({ reminder_sent_at: new Date().toISOString() }).eq('id', a.id);
    if (error) return toast.error(error.message);
    await recordAudit(user, 'COMPLIANCE_REMINDER_SENT', 'compliance_assignments', a.id, { user: a.user_name });
    toast.success(`Renewal reminder logged for ${a.user_name}.`);
    load();
  };

  const completed = assignments.filter((a) => a.status === 'completed').length;
  const expiring = assignments.filter((a) => a.status === 'expiring_soon').length;
  const overdue = assignments.filter((a) => a.status === 'overdue').length;
  const pct = assignments.length ? Math.round((completed / assignments.length) * 100) : 0;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Compliance Centre"
        subtitle="Manage mandatory training policies, track certificate renewals, flag overdue assignments, and log governance reminders."
        actions={isAdmin && <button type="button" onClick={() => setCreateOpen(true)} className="btn-primary"><Plus className="h-4 w-4" /> New Policy</button>}
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="dash-card"><p className="text-xs font-bold uppercase text-slate-500">Mandatory Policies</p><p className="mt-1 text-3xl font-extrabold text-slate-900">{reqs.length}</p></div>
        <div className="dash-card"><p className="text-xs font-bold uppercase text-slate-500">Completion Rate</p><p className="mt-1 text-3xl font-extrabold text-emerald-600">{pct}%</p></div>
        <div className="dash-card"><p className="text-xs font-bold uppercase text-slate-500">Expiring Soon</p><p className="mt-1 text-3xl font-extrabold text-amber-600">{expiring}</p></div>
        <div className="dash-card"><p className="text-xs font-bold uppercase text-slate-500">Overdue</p><p className="mt-1 text-3xl font-extrabold text-rose-600">{overdue}</p></div>
      </div>

      {loading ? <LoadingState /> : (
        <>
          <div className="grid gap-4 md:grid-cols-3">
            {reqs.map((r) => (
              <div key={r.id} className="dash-card space-y-2">
                <div className="flex items-center justify-between">
                  <Badge tone="indigo">{r.category}</Badge>
                  <ShieldCheck className="h-4 w-4 text-teal-600" />
                </div>
                <h3 className="text-sm font-bold text-slate-900">{r.title}</h3>
                <p className="text-xs text-slate-600">{r.description}</p>
                <p className="text-[11px] text-slate-500">{r.department_name} • Renew every {r.renewal_months} mo</p>
              </div>
            ))}
          </div>

          <div className="dash-card overflow-x-auto">
            <h3 className="mb-3 text-base font-bold text-slate-900">Assignment Compliance Tracking</h3>
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-100 text-[11px] uppercase text-slate-500">
                  <th className="py-2 pr-3">Employee / Trainee</th>
                  <th className="py-2 pr-3">Policy</th>
                  <th className="py-2 pr-3">Expires / Due</th>
                  <th className="py-2 pr-3">Status</th>
                  {isAdmin && <th className="py-2">Action</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {assignments.map((a) => {
                  const req = reqs.find((r) => r.id === a.requirement_id);
                  return (
                    <tr key={a.id}>
                      <td className="py-2.5 pr-3 font-bold text-slate-900">{a.user_name}</td>
                      <td className="py-2.5 pr-3 text-slate-700">{req?.title || 'Policy'}</td>
                      <td className="py-2.5 pr-3 text-slate-500">{a.expires_at || '—'}</td>
                      <td className="py-2.5 pr-3"><Badge tone={STATUS_TONE[a.status] || 'slate'}>{a.status.replace('_', ' ')}</Badge></td>
                      {isAdmin && (
                        <td className="py-2.5">
                          {(a.status === 'overdue' || a.status === 'expiring_soon') ? (
                            <button type="button" onClick={() => sendReminder(a)} className="inline-flex items-center gap-1 rounded-lg bg-amber-50 px-2.5 py-1 font-semibold text-amber-800 hover:bg-amber-100">
                              <BellRing className="h-3.5 w-3.5" /> Remind
                            </button>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-emerald-700"><CheckCircle2 className="h-3.5 w-3.5" /> OK</span>
                          )}
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}

      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Create Mandatory Compliance Policy">
        <form onSubmit={createReq} className="space-y-3">
          <div><label className="dash-label">Policy Title</label><input required className="dash-input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div><label className="dash-label">Category</label><input className="dash-input" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} /></div>
            <div><label className="dash-label">Department</label><input className="dash-input" value={form.department_name} onChange={(e) => setForm({ ...form, department_name: e.target.value })} /></div>
          </div>
          <div><label className="dash-label">Renewal Interval (months)</label><input type="number" className="dash-input" value={form.renewal_months} onChange={(e) => setForm({ ...form, renewal_months: e.target.value })} /></div>
          <div><label className="dash-label">Description</label><textarea rows={3} className="dash-input" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setCreateOpen(false)} className="btn-secondary">Cancel</button>
            <button type="submit" className="btn-primary">Create Policy</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
