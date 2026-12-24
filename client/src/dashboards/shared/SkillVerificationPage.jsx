import React, { useEffect, useState } from 'react';
import {
  Award,
  BadgeCheck,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  ExternalLink,
  History,
  Plus,
  ShieldCheck,
  ThumbsUp,
  Upload,
  XCircle,
} from 'lucide-react';
import { supabase } from '../../services/supabaseClient';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { Badge, EmptyState, LoadingState, Modal, PageHeader } from '../../components/UIPrimitives';

const STATUS_META = {
  self_reported: { label: 'Self-Reported', tone: 'slate', icon: Clock },
  pending_review: { label: 'Pending Review', tone: 'orange', icon: Clock },
  assessment_verified: { label: 'Assessment Verified', tone: 'indigo', icon: ClipboardCheck },
  trainer_verified: { label: 'Trainer Verified', tone: 'emerald', icon: BadgeCheck },
  project_verified: { label: 'Project Verified', tone: 'sky', icon: Award },
  rejected: { label: 'Needs Revision', tone: 'rose', icon: XCircle },
};

const QUICK_TESTS = {
  Python: [
    { q: 'Which data structure guarantees unique elements with O(1) average membership checks?', opts: ['list', 'set', 'tuple', 'deque'], ans: 1 },
    { q: 'What keyword defines a generator function returning values lazily?', opts: ['return', 'async', 'yield', 'lambda'], ans: 2 },
    { q: 'Which built-in pairs items from two lists into tuples?', opts: ['map()', 'zip()', 'enumerate()', 'filter()'], ans: 1 },
  ],
  'Machine Learning': [
    { q: 'Which metric best measures binary classification on heavily imbalanced data?', opts: ['Accuracy', 'F1-Score', 'MSE', 'R-Squared'], ans: 1 },
    { q: 'Which technique reduces overfitting via multiple validation splits?', opts: ['K-Fold Cross-Validation', 'Increasing epochs', 'Removing regularization', 'Sorting rows'], ans: 0 },
    { q: 'PCA is primarily used for what purpose?', opts: ['Label encoding', 'Dimensionality reduction', 'Gradient clipping', 'Data encryption'], ans: 1 },
  ],
  React: [
    { q: 'Which hook synchronizes external side effects after render?', opts: ['useMemo', 'useRef', 'useEffect', 'useId'], ans: 2 },
    { q: 'Why should list items provide a stable `key` prop?', opts: ['CSS colors', 'Accurate reconciliation across renders', 'CORS headers', 'Routing'], ans: 1 },
    { q: 'What does `React.memo` optimize?', opts: ['Database indexes', 'Unnecessary child re-renders', 'JWT signing', 'Bundle minification'], ans: 1 },
  ],
  SQL: [
    { q: 'Which clause filters grouped aggregate rows AFTER GROUP BY?', opts: ['WHERE', 'HAVING', 'LIMIT', 'DISTINCT'], ans: 1 },
    { q: 'Which join returns all rows from the left table and matching rows from the right?', opts: ['INNER JOIN', 'LEFT JOIN', 'CROSS JOIN', 'SELF JOIN'], ans: 1 },
    { q: 'What prevents SQL injection in dynamic queries?', opts: ['String concatenation', 'Parameterized queries', 'Longer passwords', 'Disabling SSL'], ans: 1 },
  ],
  Default: [
    { q: 'Why is least-privilege access control essential in software platforms?', opts: ['Reduces blast radius of misuse', 'Makes CSS shorter', 'Eliminates testing', 'Replaces backups'], ans: 0 },
    { q: 'Which practice best validates competency claims?', opts: ['Self-reporting only', 'Practical evidence & assessment', 'Guessing', 'Random badges'], ans: 1 },
  ],
};

export default function SkillVerificationPage({ mode = 'trainee' }) {
  const { user } = useAuth();
  const toast = useToast();
  const isReviewer = mode === 'trainer' || mode === 'admin';

  const [tab, setTab] = useState(isReviewer ? 'queue' : 'mine');
  const [records, setRecords] = useState([]);
  const [profiles, setProfiles] = useState({});
  const [loading, setLoading] = useState(true);

  const [addOpen, setAddOpen] = useState(false);
  const [newSkill, setNewSkill] = useState({ skillName: '', category: 'technical', proficiency: 55 });

  const [evidenceItem, setEvidenceItem] = useState(null);
  const [evidenceForm, setEvidenceForm] = useState({ method: 'project', evidenceUrl: '', evidenceNotes: '' });
  const [uploadingFile, setUploadingFile] = useState(false);

  const [testItem, setTestItem] = useState(null);
  const [testAnswers, setTestAnswers] = useState({});

  const [historyItem, setHistoryItem] = useState(null);
  const [historyEvents, setHistoryEvents] = useState([]);

  const [reviewItem, setReviewItem] = useState(null);
  const [reviewNote, setReviewNote] = useState('');
  const [busyId, setBusyId] = useState(null);

  const myProfileId = user?._id || user?.id;

  const load = async () => {
    setLoading(true);
    try {
      const [{ data: vData }, { data: pData }] = await Promise.all([
        supabase.from('skill_verifications').select('*').order('updated_at', { ascending: false }),
        supabase.from('profiles').select('id, full_name, role'),
      ]);
      setRecords(vData || []);
      const pMap = {};
      (pData || []).forEach((p) => { pMap[p.id] = p; });
      setProfiles(pMap);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const logEvent = async (verificationId, eventType, fromStatus, toStatus, note) => {
    await supabase.from('skill_verification_events').insert({
      verification_id: verificationId,
      actor_id: myProfileId,
      actor_name: user?.fullName || 'Reviewer',
      event_type: eventType,
      from_status: fromStatus,
      to_status: toStatus,
      note,
    });
  };

  // Adding a skill NEVER auto-verifies — always starts as `self_reported`
  const handleAddSkill = async (e) => {
    e.preventDefault();
    const clean = newSkill.skillName.trim();
    if (!clean) return;
    if (records.some((r) => r.user_id === myProfileId && r.skill_name.toLowerCase() === clean.toLowerCase())) {
      toast.error(`"${clean}" is already on your skill list (duplicate prevented).`);
      return;
    }

    const { data, error } = await supabase
      .from('skill_verifications')
      .insert({
        user_id: myProfileId,
        skill_name: clean,
        category: newSkill.category,
        proficiency: Number(newSkill.proficiency),
        status: 'self_reported',
        method: 'self_reported',
      })
      .select()
      .maybeSingle();

    if (error) {
      toast.error('Sign in with a verified Supabase Auth account to save skills to Postgres.');
      return;
    }
    if (data) await logEvent(data.id, 'added', null, 'self_reported', `Added "${clean}" as Self-Reported.`);
    toast.success(`Added "${clean}" as Self-Reported. Take a test or submit evidence to verify it!`);
    setAddOpen(false);
    setNewSkill({ skillName: '', category: 'technical', proficiency: 55 });
    load();
  };

  const handleUploadEvidence = async (file) => {
    if (!file || !evidenceItem) return;
    setUploadingFile(true);
    try {
      const path = `skill-evidence/${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
      const { error } = await supabase.storage.from('capacity-connect').upload(path, file);
      if (error) {
        toast.error('Upload requires a signed-in Supabase Auth session. You can paste a GitHub/Drive URL instead.');
      } else {
        const { data: pub } = supabase.storage.from('capacity-connect').getPublicUrl(path);
        setEvidenceForm((f) => ({ ...f, evidenceUrl: pub.publicUrl }));
        toast.success('Evidence file uploaded to Supabase Storage!');
      }
    } finally {
      setUploadingFile(false);
    }
  };

  const submitEvidence = async (e) => {
    e.preventDefault();
    if (!evidenceItem) return;
    if (evidenceItem.status === 'pending_review') {
      toast.info('A verification request is already pending review (duplicate request prevented).');
      return;
    }
    setBusyId(evidenceItem.id);
    const { error } = await supabase
      .from('skill_verifications')
      .update({
        status: 'pending_review',
        method: evidenceForm.method,
        evidence_url: evidenceForm.evidenceUrl,
        evidence_notes: evidenceForm.evidenceNotes,
        updated_at: new Date().toISOString(),
      })
      .eq('id', evidenceItem.id);
    setBusyId(null);

    if (error) {
      toast.error('Sign in with a verified Supabase Auth account to submit verification evidence.');
      return;
    }
    await logEvent(evidenceItem.id, 'submitted', evidenceItem.status, 'pending_review', `Submitted ${evidenceForm.method} evidence for review.`);
    toast.success('Verification request submitted to trainers!');
    setEvidenceItem(null);
    setEvidenceForm({ method: 'project', evidenceUrl: '', evidenceNotes: '' });
    load();
  };

  const submitTest = async () => {
    const qs = QUICK_TESTS[testItem.skill_name] || QUICK_TESTS.Default;
    let correct = 0;
    qs.forEach((q, idx) => {
      if (testAnswers[idx] === q.ans) correct += 1;
    });
    const pct = Math.round((correct / qs.length) * 100);
    const passed = pct >= 67;
    const nextStatus = passed ? 'assessment_verified' : testItem.status;

    const { error } = await supabase
      .from('skill_verifications')
      .update({
        status: nextStatus,
        method: passed ? 'assessment' : testItem.method,
        assessment_score: pct,
        proficiency: Math.max(testItem.proficiency, pct),
        reviewer_name: passed ? 'Assessment Engine' : testItem.reviewer_name,
        verified_at: passed ? new Date().toISOString() : testItem.verified_at,
        updated_at: new Date().toISOString(),
      })
      .eq('id', testItem.id);

    if (error) {
      toast.info(`Assessment scored ${pct}% (${passed ? 'Pass' : 'Retry'}). Sign in with Supabase Auth to persist verification.`);
    } else {
      await logEvent(testItem.id, passed ? 'verified' : 'attempted', testItem.status, nextStatus, `Skill test scored ${pct}%.`);
      toast.success(passed ? `Verified! Scored ${pct}% — badge upgraded to Assessment Verified.` : `Scored ${pct}%. Reach 67%+ to verify.`);
      load();
    }
    setTestItem(null);
    setTestAnswers({});
  };

  const handleReviewDecision = async (approved, targetStatus) => {
    if (!reviewItem) return;
    setBusyId(reviewItem.id);
    const { error } = await supabase
      .from('skill_verifications')
      .update({
        status: approved ? targetStatus : 'rejected',
        reviewer_id: myProfileId,
        reviewer_name: user?.fullName || 'Trainer',
        reviewer_note: reviewNote,
        verified_at: approved ? new Date().toISOString() : null,
        updated_at: new Date().toISOString(),
      })
      .eq('id', reviewItem.id);
    setBusyId(null);

    if (error) {
      toast.error('Trainer/Admin Supabase Auth session required to approve or reject verifications.');
      return;
    }
    await logEvent(reviewItem.id, approved ? 'approved' : 'rejected', reviewItem.status, approved ? targetStatus : 'rejected', reviewNote || 'Reviewed.');
    toast.success(approved ? `Marked as ${STATUS_META[targetStatus].label}!` : 'Sent back for revision.');
    setReviewItem(null);
    setReviewNote('');
    load();
  };

  const openHistory = async (rec) => {
    setHistoryItem(rec);
    const { data } = await supabase
      .from('skill_verification_events')
      .select('*')
      .eq('verification_id', rec.id)
      .order('created_at', { ascending: false });
    setHistoryEvents(data || []);
  };

  const endorseSkill = async (rec) => {
    const { error } = await supabase
      .from('skill_verifications')
      .update({ endorsements_count: (rec.endorsements_count || 0) + 1 })
      .eq('id', rec.id);
    if (error) toast.info('Sign in via Supabase Auth to submit peer endorsements.');
    else { toast.success(`Endorsed ${rec.skill_name}!`); load(); }
  };

  const myRecords = records.filter((r) => r.user_id === myProfileId);
  const pendingQueue = records.filter((r) => r.status === 'pending_review');
  const shown = tab === 'queue' ? pendingQueue : tab === 'all' ? records : myRecords;

  const verifiedCount = shown.filter((r) => ['assessment_verified', 'trainer_verified', 'project_verified'].includes(r.status)).length;

  if (loading) return <LoadingState label="Loading skill verification records..." />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Skill Verification"
        description="Prove real competencies via assessments, coding challenges, project evidence, peer endorsements, and trainer evaluations."
        actions={
          <button type="button" onClick={() => setAddOpen(true)} className="btn-orange !py-2 !px-4 text-xs">
            <Plus className="h-4 w-4" /> Add Skill (Self-Reported)
          </button>
        }
      />

      {/* Policy Banner */}
      <div className="flex items-start gap-2.5 rounded-2xl border border-indigo-200 bg-indigo-50/70 px-4 py-3 text-xs font-medium text-indigo-900">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" />
        <span>
          <strong>Integrity Guarantee:</strong> Adding a skill never marks it verified automatically. Skills begin as <strong>Self-Reported</strong> and earn badges only through passed assessments, approved project evidence, or trainer evaluation.
        </span>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          <button type="button" onClick={() => setTab('mine')} className={`rounded-full px-4 py-2 text-xs font-bold ${tab === 'mine' ? 'bg-[#1d1e1b] text-[#fff1ce]' : 'bg-white border border-slate-200 text-slate-600'}`}>
            My Skills ({myRecords.length})
          </button>
          {isReviewer && (
            <button type="button" onClick={() => setTab('queue')} className={`rounded-full px-4 py-2 text-xs font-bold ${tab === 'queue' ? 'bg-[#f58a1f] text-white' : 'bg-white border border-slate-200 text-slate-600'}`}>
              Verification Queue ({pendingQueue.length})
            </button>
          )}
          <button type="button" onClick={() => setTab('all')} className={`rounded-full px-4 py-2 text-xs font-bold ${tab === 'all' ? 'bg-indigo-600 text-white' : 'bg-white border border-slate-200 text-slate-600'}`}>
            All Verified Skills ({records.length})
          </button>
        </div>
        <Badge tone="emerald">{verifiedCount} Verified in View</Badge>
      </div>

      {shown.length === 0 ? (
        <EmptyState
          icon={BadgeCheck}
          title={tab === 'queue' ? 'No pending verification requests' : 'No skills recorded yet'}
          description={tab === 'queue' ? 'All submitted evidence has been reviewed.' : 'Add a skill as Self-Reported, then pass a test or submit project evidence.'}
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {shown.map((rec) => {
            const meta = STATUS_META[rec.status] || STATUS_META.self_reported;
            const StatusIcon = meta.icon;
            const ownerName = profiles[rec.user_id]?.full_name || 'Learner';
            return (
              <div key={rec.id} className="dash-card flex flex-col justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Badge tone={meta.tone}>
                      <StatusIcon className="h-3.5 w-3.5" /> {meta.label}
                    </Badge>
                    <div className="flex items-center gap-1.5">
                      {rec.is_demo && <Badge tone="slate">Demo</Badge>}
                      <span className="text-xs font-bold text-slate-500">{rec.proficiency}%</span>
                    </div>
                  </div>
                  <h3 className="mt-3 text-base font-extrabold text-slate-900">{rec.skill_name}</h3>
                  <p className="text-xs font-medium text-slate-500">
                    {ownerName} • <span className="capitalize">{rec.category}</span> • Method: {rec.method.replace('_', ' ')}
                  </p>
                  <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100">
                    <div className={`h-full rounded-full ${rec.status.includes('verified') ? 'bg-[#3aa17e]' : 'bg-indigo-500'}`} style={{ width: `${rec.proficiency}%` }} />
                  </div>
                  {rec.evidence_notes && <p className="mt-2.5 text-xs text-slate-600">{rec.evidence_notes}</p>}
                  {rec.evidence_url && (
                    <a href={rec.evidence_url} target="_blank" rel="noreferrer" className="mt-1.5 inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline">
                      View Evidence <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                  {rec.assessment_score !== null && (
                    <p className="mt-1.5 text-xs font-semibold text-emerald-700">Assessment Score: {rec.assessment_score}%</p>
                  )}
                </div>

                <div className="flex flex-wrap gap-2 border-t border-slate-100 pt-3">
                  {rec.user_id === myProfileId && rec.status === 'self_reported' && (
                    <>
                      <button type="button" onClick={() => { setTestItem(rec); setTestAnswers({}); }} className="btn-primary !py-1.5 !px-3 text-xs">
                        <ClipboardCheck className="h-3.5 w-3.5" /> Take Test
                      </button>
                      <button type="button" onClick={() => setEvidenceItem(rec)} className="btn-secondary !py-1.5 !px-3 text-xs">
                        <Upload className="h-3.5 w-3.5" /> Submit Evidence
                      </button>
                    </>
                  )}
                  {isReviewer && rec.status === 'pending_review' && (
                    <button type="button" onClick={() => setReviewItem(rec)} className="btn-emerald !py-1.5 !px-3 text-xs">
                      <CheckCircle2 className="h-3.5 w-3.5" /> Review
                    </button>
                  )}
                  {rec.user_id !== myProfileId && (
                    <button type="button" onClick={() => endorseSkill(rec)} className="btn-secondary !py-1.5 !px-2.5 text-xs">
                      <ThumbsUp className="h-3 w-3" /> {rec.endorsements_count || 0}
                    </button>
                  )}
                  <button type="button" onClick={() => openHistory(rec)} className="btn-secondary !py-1.5 !px-2.5 text-xs">
                    <History className="h-3 w-3" /> Audit Log
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add Skill Modal */}
      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Add Skill (Starts Self-Reported)">
        <form onSubmit={handleAddSkill} className="space-y-4">
          <div><label className="dash-label">Skill Name</label><input required value={newSkill.skillName} onChange={(e) => setNewSkill((p) => ({ ...p, skillName: e.target.value }))} placeholder="e.g. Python, Machine Learning, React, SQL" className="dash-input" /></div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div><label className="dash-label">Category</label><select value={newSkill.category} onChange={(e) => setNewSkill((p) => ({ ...p, category: e.target.value }))} className="dash-input"><option value="technical">Technical</option><option value="soft">Soft Skill</option></select></div>
            <div><label className="dash-label">Estimated Proficiency ({newSkill.proficiency}%)</label><input type="range" min={10} max={100} value={newSkill.proficiency} onChange={(e) => setNewSkill((p) => ({ ...p, proficiency: Number(e.target.value) }))} className="mt-2.5 w-full accent-indigo-600" /></div>
          </div>
          <p className="text-xs text-slate-500">This skill will be added as <strong>Self-Reported</strong> until validated.</p>
          <button type="submit" className="btn-primary w-full">Save Self-Reported Skill</button>
        </form>
      </Modal>

      {/* Evidence Submission Modal */}
      <Modal open={Boolean(evidenceItem)} onClose={() => setEvidenceItem(null)} title={`Submit Evidence — ${evidenceItem?.skill_name || ''}`}>
        <form onSubmit={submitEvidence} className="space-y-4">
          <div>
            <label className="dash-label">Verification Method</label>
            <select value={evidenceForm.method} onChange={(e) => setEvidenceForm((f) => ({ ...f, method: e.target.value }))} className="dash-input">
              <option value="project">Project-Based Assessment</option>
              <option value="coding_challenge">Coding Challenge</option>
              <option value="trainer_eval">Trainer Evaluation Request</option>
              <option value="course_completion">Course Completion Evidence</option>
            </select>
          </div>
          <div>
            <label className="dash-label">Upload File (Optional — Supabase Storage)</label>
            <input type="file" disabled={uploadingFile} onChange={(e) => handleUploadEvidence(e.target.files?.[0])} className="dash-input" />
          </div>
          <div><label className="dash-label">Project / Repo / Certificate URL</label><input type="url" value={evidenceForm.evidenceUrl} onChange={(e) => setEvidenceForm((f) => ({ ...f, evidenceUrl: e.target.value }))} placeholder="https://github.com/..." className="dash-input" /></div>
          <div><label className="dash-label">Evidence Notes</label><textarea required rows={3} value={evidenceForm.evidenceNotes} onChange={(e) => setEvidenceForm((f) => ({ ...f, evidenceNotes: e.target.value }))} className="dash-input" /></div>
          <button type="submit" disabled={Boolean(busyId)} className="btn-emerald w-full">Request Trainer Verification</button>
        </form>
      </Modal>

      {/* Skill Quick Test Modal */}
      <Modal open={Boolean(testItem)} onClose={() => setTestItem(null)} title={`Skill Verification Assessment — ${testItem?.skill_name || ''}`}>
        {testItem && (
          <div className="space-y-4">
            {(QUICK_TESTS[testItem.skill_name] || QUICK_TESTS.Default).map((q, qi) => (
              <div key={qi} className="rounded-xl bg-slate-50 p-4 space-y-2">
                <p className="text-sm font-bold text-slate-900">{qi + 1}. {q.q}</p>
                {q.opts.map((opt, oi) => (
                  <label key={oi} className="flex items-center gap-2 text-xs font-medium text-slate-700">
                    <input type="radio" name={`sq-${qi}`} checked={testAnswers[qi] === oi} onChange={() => setTestAnswers((p) => ({ ...p, [qi]: oi }))} />
                    {opt}
                  </label>
                ))}
              </div>
            ))}
            <button type="button" onClick={submitTest} className="btn-orange w-full">Submit &amp; Verify Skill</button>
          </div>
        )}
      </Modal>

      {/* Trainer/Admin Review Modal */}
      <Modal open={Boolean(reviewItem)} onClose={() => setReviewItem(null)} title={`Evaluate — ${reviewItem?.skill_name || ''}`}>
        {reviewItem && (
          <div className="space-y-4 text-sm">
            <p><strong>Trainee:</strong> {profiles[reviewItem.user_id]?.full_name}</p>
            <p><strong>Method:</strong> {reviewItem.method.replace('_', ' ')}</p>
            <p><strong>Notes:</strong> {reviewItem.evidence_notes}</p>
            {reviewItem.evidence_url && <a href={reviewItem.evidence_url} target="_blank" rel="noreferrer" className="text-indigo-600 underline">Open Submitted Evidence</a>}
            <div><label className="dash-label">Reviewer Feedback Note</label><textarea rows={2} value={reviewNote} onChange={(e) => setReviewNote(e.target.value)} className="dash-input" /></div>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => handleReviewDecision(true, 'trainer_verified')} className="btn-emerald flex-1">Trainer Verified</button>
              <button type="button" onClick={() => handleReviewDecision(true, 'project_verified')} className="btn-primary flex-1">Project Verified</button>
              <button type="button" onClick={() => handleReviewDecision(false, 'rejected')} className="btn-danger flex-1">Reject</button>
            </div>
          </div>
        )}
      </Modal>

      {/* History Audit Log Modal */}
      <Modal open={Boolean(historyItem)} onClose={() => setHistoryItem(null)} title={`Verification Audit History — ${historyItem?.skill_name || ''}`}>
        <div className="space-y-3">
          {historyEvents.length === 0 ? (
            <p className="text-sm text-slate-500">No historical transitions recorded yet.</p>
          ) : (
            historyEvents.map((ev) => (
              <div key={ev.id} className="rounded-xl bg-slate-50 p-3 text-xs">
                <div className="flex justify-between font-bold text-slate-900">
                  <span className="capitalize">{ev.event_type}: {ev.to_status.replace('_', ' ')}</span>
                  <span className="text-slate-400">{new Date(ev.created_at).toLocaleDateString()}</span>
                </div>
                <p className="mt-1 text-slate-600">{ev.note} — <strong>{ev.actor_name}</strong></p>
              </div>
            ))
          )}
        </div>
      </Modal>
    </div>
  );
}
