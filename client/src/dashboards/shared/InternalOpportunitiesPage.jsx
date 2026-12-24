import React, { useEffect, useState } from 'react';
import { Briefcase, Plus, Search, Send, Sparkles } from 'lucide-react';
import { supabase } from '../../services/supabaseClient';
import { computeOpportunityMatch, recordAudit } from '../../services/aiService';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { Badge, EmptyState, LoadingState, Modal, PageHeader } from '../../components/UIPrimitives';

const APP_TONE = { applied: 'sky', under_review: 'orange', shortlisted: 'indigo', accepted: 'emerald', rejected: 'rose' };

export default function InternalOpportunitiesPage({ mode = 'trainee' }) {
  const { user } = useAuth();
  const toast = useToast();
  const canManage = mode === 'admin' || mode === 'trainer';
  const myId = user?._id || user?.id;

  const [opps, setOpps] = useState([]);
  const [apps, setApps] = useState([]);
  const [verifiedSkills, setVerifiedSkills] = useState([]);
  const [allSkills, setAllSkills] = useState([]);
  const [q, setQ] = useState('');
  const [deptFilter, setDeptFilter] = useState('All');
  const [loading, setLoading] = useState(true);
  const [applyTarget, setApplyTarget] = useState(null);
  const [coverNote, setCoverNote] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState({ title: '', organization: 'Capacity Connect Internal', department: 'AI & Data Science', opportunity_type: 'Internal Project', experience_level: 'Early Career', required_skills: '', description: '' });

  const load = async () => {
    setLoading(true);
    try {
      const [{ data: o }, { data: a }, { data: sv }] = await Promise.all([
        supabase.from('career_opportunities').select('*').order('created_at', { ascending: false }),
        supabase.from('opportunity_applications').select('*').order('created_at', { ascending: false }),
        supabase.from('skill_verifications').select('skill_name, status'),
      ]);
      setOpps(o || []);
      setApps(a || []);
      setVerifiedSkills((sv || []).filter((s) => s.status === 'trainer_verified' || s.status === 'assessment_verified' || s.status === 'project_verified').map((s) => s.skill_name));
      setAllSkills((sv || []).map((s) => s.skill_name));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleApply = async (e) => {
    e.preventDefault();
    const { data: sess } = await supabase.auth.getSession();
    if (!sess?.session) return toast.info('Sign in with a verified Supabase Auth account to submit an application.');
    const match = computeOpportunityMatch(applyTarget.required_skills, verifiedSkills, allSkills);
    const { error } = await supabase.from('opportunity_applications').insert({
      opportunity_id: applyTarget.id,
      applicant_id: myId,
      applicant_name: user?.fullName || 'Applicant',
      match_score: match.score,
      match_explanation: match.explanation,
      cover_note: coverNote,
      status: 'applied',
    });
    if (error) return toast.error(error.message);
    toast.success('Application submitted! Human reviewers will evaluate your profile.');
    setApplyTarget(null);
    setCoverNote('');
    load();
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    const { data: sess } = await supabase.auth.getSession();
    if (!sess?.session) return toast.info('Sign in with a verified Admin/Trainer account to publish internal opportunities.');
    const { error } = await supabase.from('career_opportunities').insert({
      title: form.title,
      organization: form.organization,
      department: form.department,
      opportunity_type: form.opportunity_type,
      experience_level: form.experience_level,
      required_skills: form.required_skills.split(',').map((s) => s.trim()).filter(Boolean),
      description: form.description,
      status: 'open',
      posted_by: myId,
    });
    if (error) return toast.error(error.message);
    toast.success('Opportunity published!');
    setCreateOpen(false);
    setForm({ title: '', organization: 'Capacity Connect Internal', department: 'AI & Data Science', opportunity_type: 'Internal Project', experience_level: 'Early Career', required_skills: '', description: '' });
    load();
  };

  const updateAppStatus = async (app, status) => {
    const { data: sess } = await supabase.auth.getSession();
    if (!sess?.session) return toast.info('Sign in with a verified Admin/Trainer account to update application statuses.');
    const { error } = await supabase.from('opportunity_applications').update({ status, reviewed_by: myId, updated_at: new Date().toISOString() }).eq('id', app.id);
    if (error) return toast.error(error.message);
    await recordAudit(user, `OPPORTUNITY_APP_${status.toUpperCase()}`, 'opportunity_applications', app.id, { status });
    toast.success(`Application updated to ${status.replace('_', ' ')}.`);
    load();
  };

  const depts = ['All', ...Array.from(new Set(opps.map((o) => o.department || 'Engineering')))];
  const filtered = opps.filter((o) =>
    (deptFilter === 'All' || (o.department || 'Engineering') === deptFilter) &&
    (`${o.title} ${o.description} ${(o.required_skills || []).join(' ')}`.toLowerCase().includes(q.toLowerCase())),
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Internal Opportunities"
        subtitle="Discover internal projects, temporary assignments, and career roles with transparent AI skill matching. Applicants are never auto-rejected by AI scores."
        actions={canManage && (
          <button type="button" onClick={() => setCreateOpen(true)} className="btn-primary">
            <Plus className="h-4 w-4" /> Publish Opportunity
          </button>
        )}
      />

      <div className="flex flex-wrap gap-2">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search roles or skills..." className="dash-input pl-9" />
        </div>
        <select value={deptFilter} onChange={(e) => setDeptFilter(e.target.value)} className="dash-input w-auto">
          {depts.map((d) => <option key={d}>{d}</option>)}
        </select>
      </div>

      {loading ? <LoadingState /> : filtered.length === 0 ? (
        <EmptyState icon={Briefcase} title="No matching opportunities" description="Adjust filters or check back later." />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filtered.map((o) => {
            const match = computeOpportunityMatch(o.required_skills, verifiedSkills, allSkills);
            const myApp = apps.find((a) => a.opportunity_id === o.id && a.applicant_id === myId);
            return (
              <div key={o.id} className="dash-card flex flex-col gap-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap gap-1.5">
                      <Badge tone="indigo">{o.opportunity_type}</Badge>
                      <Badge tone="slate">{o.department || 'Engineering'}</Badge>
                    </div>
                    <h3 className="mt-2 text-base font-bold text-slate-900">{o.title}</h3>
                    <p className="text-xs text-slate-500">{o.organization} • {o.experience_level || 'Open Level'}</p>
                  </div>
                  <div className="shrink-0 rounded-xl bg-teal-50 px-3 py-1.5 text-center">
                    <p className="text-lg font-extrabold text-teal-700">{match.score}%</p>
                    <p className="text-[10px] font-bold uppercase text-teal-600">Match</p>
                  </div>
                </div>
                <p className="text-xs text-slate-600">{o.description}</p>
                <div className="flex flex-wrap gap-1.5">
                  {(o.required_skills || []).map((s) => (
                    <Badge key={s} tone={match.matched.includes(s) ? 'emerald' : 'slate'}>{s}</Badge>
                  ))}
                </div>
                <p className="rounded-lg bg-slate-50 px-3 py-2 text-[11px] text-slate-600">
                  <Sparkles className="mr-1 inline h-3 w-3 text-indigo-500" /> {match.explanation}
                </p>
                <div className="mt-auto flex items-center justify-between pt-1">
                  <span className="text-[11px] text-slate-500">{o.slots || 3} slots open</span>
                  {myApp ? (
                    <Badge tone={APP_TONE[myApp.status] || 'sky'}>Applied • {myApp.status.replace('_', ' ')}</Badge>
                  ) : (
                    <button type="button" onClick={() => setApplyTarget(o)} className="btn-primary py-1.5 text-xs">
                      <Send className="h-3.5 w-3.5" /> Apply Now
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {canManage && apps.length > 0 && (
        <div className="dash-card">
          <h3 className="mb-3 text-base font-bold text-slate-900">Applications Review Queue (Human Decision)</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-100 text-[11px] uppercase text-slate-500">
                  <th className="py-2 pr-3">Applicant</th>
                  <th className="py-2 pr-3">Match</th>
                  <th className="py-2 pr-3">Status</th>
                  <th className="py-2">Update</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {apps.map((a) => (
                  <tr key={a.id}>
                    <td className="py-2.5 pr-3 font-bold text-slate-900">{a.applicant_name || 'Candidate'}</td>
                    <td className="py-2.5 pr-3 font-semibold text-teal-700">{a.match_score}%</td>
                    <td className="py-2.5 pr-3"><Badge tone={APP_TONE[a.status] || 'sky'}>{a.status.replace('_', ' ')}</Badge></td>
                    <td className="py-2.5">
                      <select value={a.status} onChange={(e) => updateAppStatus(a, e.target.value)} className="dash-input w-auto py-1 text-xs">
                        <option value="applied">applied</option>
                        <option value="under_review">under_review</option>
                        <option value="shortlisted">shortlisted</option>
                        <option value="accepted">accepted</option>
                        <option value="rejected">rejected</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal open={Boolean(applyTarget)} onClose={() => setApplyTarget(null)} title={`Apply: ${applyTarget?.title || ''}`}>
        <form onSubmit={handleApply} className="space-y-3">
          <p className="text-xs text-slate-500">Explain why you are interested and highlight verifiable project or course evidence.</p>
          <textarea required rows={4} className="dash-input" value={coverNote} onChange={(e) => setCoverNote(e.target.value)} placeholder="Write your application note..." />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setApplyTarget(null)} className="btn-secondary">Cancel</button>
            <button type="submit" className="btn-primary">Submit Application</button>
          </div>
        </form>
      </Modal>

      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Publish Internal Opportunity">
        <form onSubmit={handleCreate} className="space-y-3">
          <div><label className="dash-label">Title</label><input required className="dash-input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div><label className="dash-label">Department</label><input className="dash-input" value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })} /></div>
            <div><label className="dash-label">Type</label><input className="dash-input" value={form.opportunity_type} onChange={(e) => setForm({ ...form, opportunity_type: e.target.value })} /></div>
          </div>
          <div><label className="dash-label">Required Skills (comma-separated)</label><input required className="dash-input" value={form.required_skills} onChange={(e) => setForm({ ...form, required_skills: e.target.value })} placeholder="Python, SQL, Communication" /></div>
          <div><label className="dash-label">Description</label><textarea required rows={3} className="dash-input" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setCreateOpen(false)} className="btn-secondary">Cancel</button>
            <button type="submit" className="btn-primary">Publish</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
