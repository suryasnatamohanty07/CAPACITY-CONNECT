import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import { Award, CheckCircle2, Search, ArrowLeft, XCircle } from 'lucide-react';
import { supabase } from '../services/supabaseClient';
import { BrandLogo } from '../components/BrandElements';
import { Badge } from '../components/UIPrimitives';

export default function VerifyCertificatePage() {
  const { certificateId: routeId } = useParams();
  const [certId, setCertId] = useState(routeId || 'CC-2026-DEMO01');
  const [cert, setCert] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const verify = async (id) => {
    const clean = String(id || '').trim().toUpperCase();
    if (!clean) return;
    setLoading(true);
    setError('');
    setCert(null);
    try {
      if (supabase) {
        const { data, error: qErr } = await supabase
          .from('certificates')
          .select('*')
          .eq('certificate_id', clean)
          .maybeSingle();
        if (qErr) throw qErr;
        if (!data) {
          setError(`No authentic certificate found matching "${clean}".`);
        } else {
          setCert(data);
        }
      }
    } catch (err) {
      setError(err?.message || 'Unable to verify certificate.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (routeId) verify(routeId);
  }, [routeId]);

  const shareUrl = `${window.location.origin}/verify/${encodeURIComponent(cert?.certificate_id || certId)}`;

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
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
            <Award className="h-7 w-7" />
          </div>
          <h1 className="mt-4 text-2xl font-extrabold text-slate-900">
            Public Certificate Verification
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Enter a unique Certificate ID (try <code className="font-bold text-indigo-600">CC-2026-DEMO01</code>) or scan a certificate QR code to verify authenticity directly against Supabase Postgres.
          </p>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              verify(certId);
            }}
            className="mx-auto mt-6 flex max-w-lg gap-2"
          >
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={certId}
                onChange={(e) => setCertId(e.target.value)}
                placeholder="CC-2026-DEMO01"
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

          {cert && (
            <div className="mt-8 rounded-3xl border-2 border-[#3aa17e] bg-[#fff8e7] p-6 text-left shadow-card sm:p-8">
              <div className="flex flex-col items-center gap-6 sm:flex-row sm:justify-between">
                <div>
                  <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800">
                    <CheckCircle2 className="h-4 w-4" /> VERIFIED AUTHENTIC CERTIFICATE
                  </div>
                  <h2 className="font-display-bold mt-4 text-2xl uppercase text-[#1d1e1b]">
                    {cert.course_title}
                  </h2>
                  <p className="mt-1 text-sm font-semibold text-stone-700">
                    Awarded to <strong className="text-indigo-700">{cert.trainee_name}</strong>
                  </p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <Badge tone="emerald">Score: {cert.score_percentage}%</Badge>
                    <Badge tone="orange">{cert.grade}</Badge>
                    <Badge tone="indigo">ID: {cert.certificate_id}</Badge>
                  </div>
                  <p className="mt-3 text-xs text-stone-500">
                    Trainer: {cert.trainer_name} • Issued: {new Date(cert.issue_date).toLocaleDateString()} • Code: {cert.verification_code}
                  </p>
                </div>
                <div className="shrink-0 rounded-2xl border border-slate-200 bg-white p-3 text-center">
                  <QRCodeSVG value={shareUrl} size={116} />
                  <p className="mt-1 text-[10px] font-bold uppercase text-slate-500">Scan to verify</p>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
