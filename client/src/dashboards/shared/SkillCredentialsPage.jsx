import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import { BadgeCheck, ExternalLink, Plus, ShieldAlert } from 'lucide-react';
import { supabase } from '../../services/supabaseClient';
import { recordAudit } from '../../services/aiService';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { Badge, LoadingState, Modal, PageHeader } from '../../components/UIPrimitives';

const TONE = { verified: 'emerald', pending: 'orange', revoked: 'rose', expired: 'slate' };

export default function SkillCredentialsPage({ mode = 'trainee' }) {
  const { user } = useAuth();
  const toast = useToast();
  const canIssue = mode === 'trainer' || mode === 'admin';
  const myId = user?._id || user?.id;

  const [creds, setCreds] = useState([]);
  const [profiles, setProfiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [issueOpen, setIssueOpen] = useState(false);
  const [form, setForm] = useState({ holder_id: '', skill_name: '', skill_category: 'technical', method: 'trainer_approval', summary: '' });

  const load = async () => {
    setLoading(true);
    try {
      const [{ data: c }, { data: p }] = await Promise.all([
        supabase.from('skill_credentials').select('*').order('created_at', { ascending: false }),
        supabase.from('profiles').select('id, full_name, role').eq('role', 'trainee'),
      ]);
      setCreds(c || []);
      setProfiles(p || []);
      if (p?.[0]) setForm((prev) => ({ ...prev, holder_id: prev.holder_id || p[0].id }));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const issueCredential = async (e) => {
    e.preventDefault();
    const { data: sess } = await supabase.auth.getSession();
    if (!sess?.session) return toast.info('Sign in with a verified Trainer/Admin Supabase Auth account to issue verifiable credentials.');
    const holder = profiles.find((p) => p.id === form.holder_id);
    const cid = `CC-CRED-${new Date().getFullYear()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
    const { error } = await supabase.from('skill_credentials').insert({
      credential_id: cid,
      holder_id: form.holder_id,
      holder_name: holder?.full_name || 'Learner',
      skill_name: form.skill_name,
      skill_category: form.skill_category,
      issuer_id: myId,
      issuer_name: user?.fullName || 'Authorized Trainer',
      status: 'verified',
      verification_method: form.method,
      public_summary: form.summary,
    });
    if (error) return toast.error(error.message);
    await recordAudit(user, 'CREDENTIAL_ISSUED', 'skill_credentials', cid, { holder: holder?.full_name, skill: form.skill_name });
    toast.success(`Issued credential ${cid}`);
    setIssueOpen(false);
    load();
  };

  const setStatus = async (c, status, revokeReason = null) => {
    const { data: sess } = await supabase.auth.getSession();
    if (!sess?.session) return toast.info('Sign in with a verified Trainer/Admin account to change credential status.');
    const { error } = await supabase.from('skill_credentials').update({ status, revoke_reason: revokeReason }).eq('id', c.id);
    if (error) return toast.error(error.message);
    await recordAudit(user, `CREDENTIAL_${status.toUpperCase()}`, 'skill_credentials', c.credential_id, { reason: revokeReason });
    toast.success(`Credential marked ${status}.`);
    load();
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Verifiable Skill Credentials"
        subtitle="Evidence-backed digital credentials linked to projects, assessments, and trainer approvals. Each credential includes a QR code and public verification URL."
        actions={canIssue && (
          <button type="button" onClick={() => setIssueOpen(true)} className="btn-primary">
            <Plus className="h-4 w-4" /> Issue Credential
          </button>
        )}
      />

      {loading ? <LoadingState /> : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {creds.map((c) => {
            const url = `${window.location.origin}/credential/${encodeURIComponent(c.credential_id)}`;
            return (
              <div key={c.id} className="dash-card flex flex-col gap-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap gap-1.5">
                      <Badge tone={TONE[c.status] || 'slate'}>{c.status}</Badge>
                      {c.is_demo && <Badge tone="slate">Demo</Badge>}
                    </div>
                    <h3 className="mt-2 text-lg font-extrabold text-slate-900">{c.skill_name}</h3>
                    <p className="text-xs font-semibold text-indigo-700">{c.holder_name}</p>
                    <p className="mt-1 text-[11px] text-slate-500">ID: <code>{c.credential_id}</code></p>
                  </div>
                  <div className="rounded-xl border border-slate-100 bg-white p-1.5">
                    <QRCodeSVG value={url} size={64} />
                  </div>
                </div>
                <p className="text-xs text-slate-600">{c.public_summary}</p>
                <p className="text-[11px] text-slate-500">Issuer: {c.issuer_name} • Issued: {c.issue_date}</p>
                <div className="mt-auto flex flex-wrap gap-2 pt-2">
                  <Link to={`/credential/${encodeURIComponent(c.credential_id)}`} className="btn-secondary flex-1 py-1.5 text-xs">
                    <ExternalLink className="h-3.5 w-3.5" /> Public Verify
                  </Link>
                  {canIssue && c.status === 'pending' && (
                    <button type="button" onClick={() => setStatus(c, 'verified')} className="btn-emerald py-1.5 text-xs">
                      <BadgeCheck className="h-3.5 w-3.5" /> Approve
                    </button>
                  )}
                  {canIssue && c.status === 'verified' && (
                    <button type="button" onClick={() => setStatus(c, 'revoked', 'Revoked by authorized issuer')} className="btn-danger py-1.5 text-xs">
                      <ShieldAlert className="h-3.5 w-3.5" /> Revoke
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal open={issueOpen} onClose={() => setIssueOpen(false)} title="Issue Verified Skill Credential">
        <form onSubmit={issueCredential} className="space-y-3">
          <div>
            <label className="dash-label">Recipient Trainee</label>
            <select className="dash-input" value={form.holder_id} onChange={(e) => setForm({ ...form, holder_id: e.target.value })}>
              {profiles.map((p) => <option key={p.id} value={p.id}>{p.full_name}</option>)}
            </select>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div><label className="dash-label">Verified Skill</label><input required className="dash-input" value={form.skill_name} onChange={(e) => setForm({ ...form, skill_name: e.target.value })} placeholder="Python" /></div>
            <div><label className="dash-label">Method</label><select className="dash-input" value={form.method} onChange={(e) => setForm({ ...form, method: e.target.value })}><option value="trainer_approval">Trainer Approval</option><option value="project_and_trainer">Project & Trainer</option><option value="assessment_and_project">Assessment & Project</option></select></div>
          </div>
          <div><label className="dash-label">Public Evidence Summary</label><textarea required rows={3} className="dash-input" value={form.summary} onChange={(e) => setForm({ ...form, summary: e.target.value })} /></div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setIssueOpen(false)} className="btn-secondary">Cancel</button>
            <button type="submit" className="btn-primary">Issue Credential</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
