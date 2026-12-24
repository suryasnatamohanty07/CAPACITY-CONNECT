import React, { useEffect, useState } from 'react';
import { BadgeCheck, CheckCircle2, ExternalLink, FolderKanban, Plus, Sparkles, XCircle } from 'lucide-react';
import { supabase } from '../../services/supabaseClient';
import { invokeAgents, recordAudit } from '../../services/aiService';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { Badge, EmptyState, LoadingState, Modal, PageHeader } from '../../components/UIPrimitives';

const STATUS_BADGE = {
  self_reported: 'slate',
  pending_verification: 'orange',
  trainer_verified: 'emerald',
  assessment_verified: 'indigo',
  submitted: 'sky',
  rejected: 'rose',
};

export default function ProjectSkillIntelligencePage({ mode = 'trainee' }) {
  const { user } = useAuth();
  const toast = useToast();
  const isReviewer = mode === 'trainer' || mode === 'admin';
  const myId = user?._id || user?.id;

  const [projects, setProjects] = useState([]);
  const [evidence, setEvidence] = useState([]);
  const [loading, setLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [form, setForm] = useState({
    title: '',
    category: 'Artificial Intelligence',
    description: '',
    objectives: '',
    tech_stack: '',
    github_url: '',
    live_url: '',
    team_members: '',
    responsibilities: '',
  });
  const [previewReport, setPreviewReport] = useState(null);

  const load = async () => {
    setLoading(true);
    try {
      const [{ data: p }, { data: ev }] = await Promise.all([
        supabase.from('projects').select('*').order('created_at', { ascending: false }),
        supabase.from('project_skill_evidence').select('*').order('created_at', { ascending: false }),
      ]);
      setProjects(p || []);
      setEvidence(ev || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const analyzePreview = async () => {
    if (!form.title || !form.description) return toast.warning('Enter a project title and description first.');
    setAnalyzing(true);
    try {
      const res = await invokeAgents('project_skill_map', '', {
        title: form.title,
        description: form.description,
        objectives: form.objectives,
        tech_stack: form.tech_stack.split(',').map((s) => s.trim()).filter(Boolean),
        responsibilities: form.responsibilities,
      });
      if (res?.success) {
        setPreviewReport(res);
        toast.success('AI extracted project competencies. Skills remain pending until verified.');
      } else {
        toast.error(res?.message || 'Unable to analyze project.');
      }
    } finally {
      setAnalyzing(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const { data: sess } = await supabase.auth.getSession();
    if (!sess?.session) return toast.info('Sign in with a verified Supabase Auth account to persist new project submissions.');
    const report = previewReport || (await invokeAgents('project_skill_map', '', {
      title: form.title,
      description: form.description,
      objectives: form.objectives,
      tech_stack: form.tech_stack.split(',').map((s) => s.trim()).filter(Boolean),
      responsibilities: form.responsibilities,
    }));

    const { data: inserted, error } = await supabase.from('projects').insert({
      trainee_id: myId,
      title: form.title,
      category: form.category,
      description: form.description,
      objectives: form.objectives,
      tech_stack: form.tech_stack.split(',').map((s) => s.trim()).filter(Boolean),
      github_url: form.github_url || null,
      live_url: form.live_url || null,
      team_members: form.team_members.split(',').map((s) => s.trim()).filter(Boolean),
      responsibilities: form.responsibilities,
      status: 'pending_verification',
      ai_skill_report: report?.success ? { technical: report.technical, soft: report.soft, summary: report.summary } : null,
      is_public: true,
    }).select().single();

    if (error) return toast.error(error.message);

    if (report?.success && inserted) {
      const rows = [
        ...(report.technical || []).map((s) => ({ project_id: inserted.id, trainee_id: myId, skill_name: s, skill_category: 'technical', source: 'ai_extracted', evidence_summary: `Extracted from ${form.title}`, verification_status: 'pending_verification' })),
        ...(report.soft || []).map((s) => ({ project_id: inserted.id, trainee_id: myId, skill_name: s, skill_category: 'soft', source: 'ai_extracted', evidence_summary: `Demonstrated in ${form.title}`, verification_status: 'pending_verification' })),
      ];
      if (rows.length) await supabase.from('project_skill_evidence').insert(rows);
    }

    toast.success('Project submitted for skill verification!');
    setCreateOpen(false);
    setPreviewReport(null);
    setForm({ title: '', category: 'Artificial Intelligence', description: '', objectives: '', tech_stack: '', github_url: '', live_url: '', team_members: '', responsibilities: '' });
    load();
  };

  const reviewSkill = async (ev, nextStatus) => {
    const { data: sess } = await supabase.auth.getSession();
    if (!sess?.session) return toast.info('Sign in with a verified Trainer/Admin Supabase Auth account to verify project skills.');
    const { error } = await supabase.from('project_skill_evidence').update({
      verification_status: nextStatus,
      reviewer_id: myId,
      reviewer_note: nextStatus === 'trainer_verified' ? 'Verified from project evidence.' : 'Additional evidence requested.',
      updated_at: new Date().toISOString(),
    }).eq('id', ev.id);
    if (error) return toast.error(error.message);

    if (nextStatus === 'trainer_verified') {
      await supabase.from('skill_verifications').insert({
        user_id: ev.trainee_id,
        skill_name: ev.skill_name,
        category: ev.skill_category,
        status: 'trainer_verified',
        method: 'project',
        proficiency: 80,
        evidence_notes: ev.evidence_summary,
        reviewer_id: myId,
        reviewer_name: user?.fullName || 'Trainer',
        verified_at: new Date().toISOString(),
      });
    }
    await recordAudit(user, `PROJECT_SKILL_${nextStatus.toUpperCase()}`, 'project_skill_evidence', ev.id, { skill: ev.skill_name });
    toast.success(`Skill marked ${nextStatus.replace('_', ' ')}.`);
    load();
  };

  const verifiedCount = evidence.filter((e) => e.verification_status === 'trainer_verified' || e.verification_status === 'assessment_verified').length;
  const pendingCount = evidence.filter((e) => e.verification_status === 'pending_verification').length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Project Skill Intelligence"
        subtitle="Map practical projects to technical and soft competencies. Extracted skills remain Pending Verification until reviewed by a trainer."
        actions={
          <button type="button" onClick={() => setCreateOpen(true)} className="btn-primary">
            <Plus className="h-4 w-4" /> Submit Project
          </button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="dash-card"><p className="text-xs font-bold uppercase text-slate-500">Submitted Projects</p><p className="mt-1 text-3xl font-extrabold text-slate-900">{projects.length}</p></div>
        <div className="dash-card"><p className="text-xs font-bold uppercase text-slate-500">Verified Skills (Evidence)</p><p className="mt-1 text-3xl font-extrabold text-emerald-600">{verifiedCount}</p></div>
        <div className="dash-card"><p className="text-xs font-bold uppercase text-slate-500">Pending Verification</p><p className="mt-1 text-3xl font-extrabold text-amber-600">{pendingCount}</p></div>
      </div>

      {loading ? <LoadingState /> : projects.length === 0 ? (
        <EmptyState icon={FolderKanban} title="No projects submitted yet" description="Submit a project with objectives and technologies to extract verifiable skills." />
      ) : (
        <div className="space-y-4">
          {projects.map((p) => {
            const pEv = evidence.filter((e) => e.project_id === p.id);
            return (
              <div key={p.id} className="dash-card space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-lg font-bold text-slate-900">{p.title}</h3>
                      <Badge tone={STATUS_BADGE[p.status] || 'slate'}>{(p.status || 'submitted').replace('_', ' ')}</Badge>
                      {p.is_demo && <Badge tone="slate">Demo Data</Badge>}
                    </div>
                    <p className="mt-1 text-sm text-slate-600">{p.description}</p>
                    {p.objectives && <p className="mt-1 text-xs text-slate-500"><strong>Objectives:</strong> {p.objectives}</p>}
                  </div>
                  <div className="flex gap-2">
                    {p.github_url && (
                      <a href={p.github_url} target="_blank" rel="noreferrer" className="btn-secondary text-xs">
                        <ExternalLink className="h-3.5 w-3.5" /> Repo
                      </a>
                    )}
                    {p.live_url && (
                      <a href={p.live_url} target="_blank" rel="noreferrer" className="btn-secondary text-xs">
                        <ExternalLink className="h-3.5 w-3.5" /> Demo
                      </a>
                    )}
                  </div>
                </div>

                {p.ai_skill_report && (
                  <div className="rounded-xl border border-indigo-100 bg-indigo-50/40 p-3.5 text-xs">
                    <p className="font-bold text-indigo-800"><Sparkles className="mr-1 inline h-3.5 w-3.5" /> AI Skill Mapping Summary</p>
                    <p className="mt-1 text-slate-600">{p.ai_skill_report.summary}</p>
                  </div>
                )}

                <div>
                  <p className="mb-2 text-xs font-bold uppercase text-slate-500">Skill Evidence Breakdown ({pEv.length})</p>
                  <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                    {pEv.map((ev) => (
                      <div key={ev.id} className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
                        <div>
                          <p className="text-xs font-bold text-slate-900">{ev.skill_name}</p>
                          <p className="text-[10px] text-slate-500 capitalize">{ev.skill_category} • {ev.verification_status.replace('_', ' ')}</p>
                        </div>
                        {isReviewer && ev.verification_status === 'pending_verification' ? (
                          <div className="flex gap-1">
                            <button type="button" onClick={() => reviewSkill(ev, 'trainer_verified')} className="rounded-lg bg-emerald-100 p-1 text-emerald-700 hover:bg-emerald-200" title="Verify skill">
                              <CheckCircle2 className="h-4 w-4" />
                            </button>
                            <button type="button" onClick={() => reviewSkill(ev, 'rejected')} className="rounded-lg bg-rose-100 p-1 text-rose-700 hover:bg-rose-200" title="Request more evidence">
                              <XCircle className="h-4 w-4" />
                            </button>
                          </div>
                        ) : (
                          ev.verification_status === 'trainer_verified' && <BadgeCheck className="h-4 w-4 shrink-0 text-emerald-600" />
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Submit Project for AI Skill Mapping" maxWidth="max-w-2xl">
        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <div><label className="dash-label">Project Title</label><input required className="dash-input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="AI Healthcare Assistant" /></div>
            <div><label className="dash-label">Category</label><input className="dash-input" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} /></div>
          </div>
          <div><label className="dash-label">Description</label><textarea required rows={3} className="dash-input" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Describe architecture, datasets, and outcomes..." /></div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div><label className="dash-label">Technologies (comma-separated)</label><input className="dash-input" value={form.tech_stack} onChange={(e) => setForm({ ...form, tech_stack: e.target.value })} placeholder="Python, Machine Learning, API Integration" /></div>
            <div><label className="dash-label">Team Members (comma-separated)</label><input className="dash-input" value={form.team_members} onChange={(e) => setForm({ ...form, team_members: e.target.value })} /></div>
          </div>
          <div><label className="dash-label">Objectives & Individual Responsibilities</label><input className="dash-input" value={form.responsibilities} onChange={(e) => setForm({ ...form, responsibilities: e.target.value })} placeholder="Built NLP pipeline and coordinated API testing" /></div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div><label className="dash-label">GitHub URL</label><input className="dash-input" value={form.github_url} onChange={(e) => setForm({ ...form, github_url: e.target.value })} placeholder="https://github.com/..." /></div>
            <div><label className="dash-label">Live Demo URL</label><input className="dash-input" value={form.live_url} onChange={(e) => setForm({ ...form, live_url: e.target.value })} placeholder="https://..." /></div>
          </div>

          <div className="flex flex-wrap gap-2 pt-2">
            <button type="button" onClick={analyzePreview} disabled={analyzing} className="btn-secondary">
              <Sparkles className="h-4 w-4 text-indigo-600" /> {analyzing ? 'Extracting...' : 'Preview AI Skill Mapping'}
            </button>
            <button type="submit" className="btn-primary ml-auto">Submit for Verification</button>
          </div>

          {previewReport && (
            <div className="rounded-xl border border-teal-200 bg-teal-50/50 p-3 text-xs">
              <p className="font-bold text-teal-900">Extracted Preview (Pending Verification until Trainer Sign-off)</p>
              <p className="mt-1"><strong>Technical:</strong> {(previewReport.technical || []).join(', ') || 'None detected'}</p>
              <p className="mt-0.5"><strong>Soft:</strong> {(previewReport.soft || []).join(', ') || 'None detected'}</p>
            </div>
          )}
        </form>
      </Modal>
    </div>
  );
}
