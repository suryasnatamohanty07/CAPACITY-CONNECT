import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import { ArrowLeft, BadgeCheck, CheckCircle2, Clock, FileCheck, Search, ShieldAlert, XCircle } from 'lucide-react';
import { supabase } from '../services/supabaseClient';
import { BrandLogo } from '../components/BrandElements';
import { Badge } from '../components/UIPrimitives';

const STATUS_STYLE = {
  verified: { tone: 'emerald', label: 'VERIFIED CREDENTIAL', icon: CheckCircle2, box: 'border-emerald-500 bg-emerald-50/40' },
  pending: { tone: 'orange', label: 'PENDING VERIFICATION', icon: Clock, box: 'border-amber-400 bg-amber-50/40' },
  revoked: { tone: 'rose', label: 'REVOKED', icon: ShieldAlert, box: 'border-rose-500 bg-rose-50/40' },
  expired: { tone: 'slate', label: 'EXPIRED', icon: XCircle, box: 'border-slate-400 bg-slate-50' },
};

export default function VerifyCredentialPage() {
  const { credentialId: routeId } = useParams();
  const [cid, setCid] = useState(routeId || 'CC-CRED-2026-PY01');
  const [record, setRecord] = useState(null);
  const [evidence, setEvidence] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const verify = async (id) => {
    const clean = String(id || '').trim().toUpperCase();
    if (!clean) return;
    setLoading(true);
    setError('');
    setRecord(null);
    setEvidence([]);
    try {
      const { data, error: qErr } = await supabase
        .from('skill_credentials')
        .select('*')
        .eq('credential_id', clean)
        .maybeSingle();
      if (qErr) throw qErr;
      if (!data) {
        setError(`No skill credential found matching "${clean}".`);
        return;
      }
      setRecord(data);
      const { data: ev } = await supabase
        .from('credential_evidence')
        .select('*')
        .eq('credential_id', data.id)
        .eq('is_public', true);
      setEvidence(ev || []);
    } catch (err) {
      setError(err?.message || 'Verification lookup failed.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    verify(routeId || 'CC-CRED-2026-PY01');
  }, [routeId]);

  const meta = STATUS_STYLE[record?.status] || STATUS_STYLE.pending;
  const Icon = meta.icon;
  const shareUrl = `${window.location.origin}/credential/${encodeURIComponent(record?.credential_id || cid)}`;

  return (
    <div className="min-h-screen bg-[#f6f7fb]">
      <header className="bg-chalk-grid border-b border-white/10 px-6 py-4">
        <div className="mx-auto flex max-w-4xl items-center justify-between">
          <Link to="/"><BrandLogo light /></Link>
          <Link to="/" className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-200 hover:text-white">
            <ArrowLeft className="h-4 w-4" /> Home
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-12">
        <div className="dash-card text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-50 text-teal-600">
            <BadgeCheck className="h-7 w-7" />
          </div>
          <h1 className="mt-4 text-2xl font-extrabold text-slate-900">Verifiable Skill Credential Check</h1>
          <p className="mt-1 text-sm text-slate-500">
            Verify competency credentials (try <code className="font-bold text-indigo-600">CC-CRED-2026-PY01</code>) directly against Capacity Connect Postgres records.
          </p>

          <form
            onSubmit={(e) => { e.preventDefault(); verify(cid); }}
            className="mx-auto mt-6 flex max-w-lg gap-2"
          >
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={cid}
                onChange={(e) => setCid(e.target.value)}
                placeholder="CC-CRED-2026-PY01"
                className="dash-input pl-9 uppercase"
              />
            </div>
            <button type="submit" disabled={loading} className="btn-primary">
              {loading ? 'Checking...' : 'Verify'}
            </button>
          </form>

          {error && (
            <div className="mx-auto mt-6 flex max-w-lg items-center gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700">
              <XCircle className="h-5 w-5 shrink-0" /> {error}
            </div>
          )}

          {record && (
            <div className={`mt-8 rounded-3xl border-2 p-6 text-left shadow-card sm:p-8 ${meta.box}`}>
              <div className="flex flex-col items-center gap-6 sm:flex-row sm:justify-between">
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone={meta.tone}><Icon className="mr-1 h-3.5 w-3.5" /> {meta.label}</Badge>
                    {record.is_demo && <Badge tone="slate">Demo Seed Record</Badge>}
                  </div>
                  <h2 className="font-display-bold text-2xl uppercase text-[#1d1e1b]">{record.skill_name}</h2>
                  <p className="text-sm text-slate-700">
                    Holder: <strong>{record.holder_name}</strong> • Issuer: <strong>{record.issuing_org}</strong> ({record.issuer_name || 'Authorized Reviewer'})
                  </p>
                  <p className="text-xs text-slate-600">{record.public_summary}</p>
                  <div className="flex flex-wrap gap-2 pt-2 text-xs text-slate-500">
                    <span>ID: <code>{record.credential_id}</code></span>
                    <span>• Issued: {record.issue_date}</span>
                    {record.expiry_date && <span>• Expires: {record.expiry_date}</span>}
                  </div>
                  {record.revoke_reason && (
                    <p className="rounded-lg bg-rose-100 px-3 py-1.5 text-xs font-semibold text-rose-800">
                      Revocation reason: {record.revoke_reason}
                    </p>
                  )}
                </div>
                <div className="shrink-0 rounded-2xl border border-slate-200 bg-white p-3 text-center">
                  <QRCodeSVG value={shareUrl} size={116} />
                  <p className="mt-1 text-[10px] font-bold uppercase text-slate-500">Scan to verify</p>
                </div>
              </div>

              {evidence.length > 0 && (
                <div className="mt-6 border-t border-slate-200/70 pt-4">
                  <h3 className="text-xs font-bold uppercase tracking-wide text-slate-600">Linked Public Evidence</h3>
                  <div className="mt-2 grid gap-2 sm:grid-cols-2">
                    {evidence.map((ev) => (
                      <div key={ev.id} className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs">
                        <FileCheck className="h-4 w-4 text-teal-600" />
                        <div>
                          <p className="font-bold text-slate-800">{ev.evidence_title}</p>
                          <p className="text-slate-500 capitalize">{ev.evidence_type.replace('_', ' ')}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
