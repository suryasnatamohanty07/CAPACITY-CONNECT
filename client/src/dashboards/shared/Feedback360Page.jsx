import React, { useEffect, useState } from 'react';
import { RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar, Legend, Tooltip, ResponsiveContainer } from 'recharts';
import { Lock, Send, Users } from 'lucide-react';
import { supabase } from '../../services/supabaseClient';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { Badge, LoadingState, Modal, PageHeader } from '../../components/UIPrimitives';

const CATEGORIES = ['Technical Knowledge', 'Communication', 'Teamwork', 'Problem Solving', 'Leadership', 'Creativity', 'Time Management', 'Collaboration'];

export default function Feedback360Page() {
  const { user } = useAuth();
  const toast = useToast();
  const myId = user?._id || user?.id;

  const [forms, setForms] = useState([]);
  const [responses, setResponses] = useState([]);
  const [selectedForm, setSelectedForm] = useState(null);
  const [submitOpen, setSubmitOpen] = useState(false);
  const [sourceRole, setSourceRole] = useState(user?.role === 'trainer' ? 'trainer' : 'peer');
  const [isAnon, setIsAnon] = useState(true);
  const [ratings, setRatings] = useState(Object.fromEntries(CATEGORIES.map((c) => [c, 4])));
  const [strengths, setStrengths] = useState('');
  const [improvements, setImprovements] = useState('');
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    const [{ data: f }, { data: r }] = await Promise.all([
      supabase.from('feedback_forms').select('*').order('created_at', { ascending: false }),
      // Always read from privacy-safe view that masks responder_id for anonymous rows!
      supabase.from('feedback_responses_safe').select('*').order('created_at', { ascending: false }),
    ]);
    setForms(f || []);
    setResponses(r || []);
    setSelectedForm((prev) => prev || (f || [])[0] || null);
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const submitFeedback = async (e) => {
    e.preventDefault();
    const { data: sess } = await supabase.auth.getSession();
    if (!sess?.session) return toast.info('Sign in with a verified Supabase Auth account to submit 360 feedback.');
    const { error } = await supabase.from('feedback_responses').insert({
      form_id: selectedForm.id,
      subject_id: selectedForm.subject_id,
      responder_id: isAnon ? null : myId,
      source_role: sourceRole,
      is_anonymous: isAnon,
      ratings,
      strengths,
      improvements,
    });
    if (error) return toast.error(error.message);
    toast.success('360 feedback recorded privately.');
    setSubmitOpen(false);
    setStrengths('');
    setImprovements('');
    load();
  };

  const formResps = responses.filter((r) => selectedForm && r.form_id === selectedForm.id);
  const selfResps = formResps.filter((r) => r.source_role === 'self');
  const otherResps = formResps.filter((r) => r.source_role !== 'self');

  const avgCat = (arr, cat) =>
    arr.length ? Number((arr.reduce((s, r) => s + Number(r.ratings?.[cat] || 0), 0) / arr.length).toFixed(2)) : 0;

  const radarData = CATEGORIES.map((c) => ({
    category: c.split(' ')[0],
    full: c,
    Self: avgCat(selfResps, c),
    PeersAndTrainers: avgCat(otherResps, c),
  }));

  return (
    <div className="space-y-6">
      <PageHeader
        title="360-Degree Feedback"
        subtitle="Structured multi-source development feedback from trainers, mentors, teammates, peers, and self-assessment. Anonymous responses never expose responder identity."
        actions={selectedForm && (
          <button type="button" onClick={() => setSubmitOpen(true)} className="btn-primary">
            <Send className="h-4 w-4" /> Submit Feedback
          </button>
        )}
      />

      <div className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-900">
        <Lock className="h-4 w-4 shrink-0" />
        <span><strong>Anonymity Enforced at Database Layer:</strong> Reads query <code>feedback_responses_safe</code>, which masks <code>responder_id</code> as <code>NULL</code> for all anonymous feedback.</span>
      </div>

      {loading ? <LoadingState /> : (
        <div className="grid gap-5 lg:grid-cols-3">
          <div className="dash-card space-y-3">
            <h2 className="text-sm font-bold uppercase text-slate-500">Active Forms ({forms.length})</h2>
            {forms.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setSelectedForm(f)}
                className={`w-full rounded-xl border p-3 text-left transition ${selectedForm?.id === f.id ? 'border-indigo-600 bg-indigo-50' : 'border-slate-200 hover:bg-slate-50'}`}
              >
                <p className="text-sm font-bold text-slate-900">{f.title}</p>
                <p className="mt-0.5 text-xs text-slate-500">Subject: {f.subject_name} • Due: {f.due_date || 'Open'}</p>
              </button>
            ))}
          </div>

          <div className="dash-card lg:col-span-2 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Users className="h-5 w-5 text-indigo-600" />
                <h2 className="text-base font-bold text-slate-900">Self vs Peer & Trainer Comparison</h2>
              </div>
              <Badge tone="indigo">{formResps.length} responses</Badge>
            </div>

            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart data={radarData}>
                  <PolarGrid />
                  <PolarAngleAxis dataKey="category" tick={{ fontSize: 11 }} />
                  <PolarRadiusAxis domain={[0, 5]} />
                  <Radar name="Self" dataKey="Self" stroke="#6366f1" fill="#6366f1" fillOpacity={0.25} />
                  <Radar name="Peers / Trainer" dataKey="PeersAndTrainers" stroke="#0d9488" fill="#0d9488" fillOpacity={0.25} />
                  <Tooltip />
                  <Legend />
                </RadarChart>
              </ResponsiveContainer>
            </div>

            <div className="space-y-2 border-t border-slate-100 pt-3">
              <h3 className="text-xs font-bold uppercase text-slate-500">Aggregated Comments</h3>
              {formResps.map((r) => (
                <div key={r.id} className="rounded-xl border border-slate-100 bg-slate-50 p-3 text-xs">
                  <div className="mb-1 flex items-center gap-2">
                    <Badge tone={r.source_role === 'self' ? 'indigo' : 'teal'}>{r.source_role}</Badge>
                    {r.is_anonymous && <Badge tone="slate">Anonymous (Identity Hidden)</Badge>}
                  </div>
                  {r.strengths && <p className="text-slate-700"><strong>Strengths:</strong> {r.strengths}</p>}
                  {r.improvements && <p className="text-slate-600"><strong>Growth Suggestion:</strong> {r.improvements}</p>}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      <Modal open={submitOpen} onClose={() => setSubmitOpen(false)} title="Submit 360 Development Feedback">
        <form onSubmit={submitFeedback} className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <select value={sourceRole} onChange={(e) => setSourceRole(e.target.value)} className="dash-input w-auto text-xs">
              <option value="self">Self-Assessment</option>
              <option value="trainer">Trainer</option>
              <option value="mentor">Mentor</option>
              <option value="teammate">Project Teammate</option>
              <option value="peer">Peer</option>
            </select>
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700">
              <input type="checkbox" checked={isAnon} onChange={(e) => setIsAnon(e.target.checked)} /> Submit anonymously
            </label>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {CATEGORIES.map((c) => (
              <div key={c} className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50 px-2.5 py-1.5 text-xs">
                <span>{c}</span>
                <input type="number" min={1} max={5} value={ratings[c]} onChange={(e) => setRatings({ ...ratings, [c]: Number(e.target.value) })} className="w-12 rounded border border-slate-200 px-1 py-0.5 text-center" />
              </div>
            ))}
          </div>
          <textarea rows={2} placeholder="Observed strengths..." className="dash-input" value={strengths} onChange={(e) => setStrengths(e.target.value)} />
          <textarea rows={2} placeholder="Constructive growth suggestions..." className="dash-input" value={improvements} onChange={(e) => setImprovements(e.target.value)} />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setSubmitOpen(false)} className="btn-secondary">Cancel</button>
            <button type="submit" className="btn-primary">Submit Feedback</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
