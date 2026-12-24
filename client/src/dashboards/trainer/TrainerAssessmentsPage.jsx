import React, { useEffect, useState } from 'react';
import { ClipboardCheck, Eye, Plus, Trash2 } from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { Badge, EmptyState, LoadingState, Modal, PageHeader } from '../../components/UIPrimitives';

const blankQuestion = () => ({
  questionText: '',
  questionType: 'mcq',
  options: ['', '', '', ''],
  correctOptionIndex: 0,
  marks: 5,
});

export default function TrainerAssessmentsPage({ kind = 'assessment' }) {
  const toast = useToast();
  const isSurvey = kind === 'questionnaire';

  const [items, setItems] = useState([]);
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [submissionsModal, setSubmissionsModal] = useState(null);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    title: '',
    description: '',
    course: '',
    subject: '',
    durationMinutes: 20,
    passPercentage: isSurvey ? 0 : 60,
    maxAttempts: isSurvey ? 1 : 2,
    deadline: new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10),
    status: 'published',
    questions: [blankQuestion()],
  });

  const load = async () => {
    setLoading(true);
    try {
      const [aRes, cRes] = await Promise.all([
        api.get('/assessments', { params: { kind, mine: 'true' } }),
        api.get('/courses', { params: { mine: 'true' } }),
      ]);
      setItems(aRes.data.assessments || []);
      setCourses(cRes.data.courses || []);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [kind]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post('/assessments', { ...form, kind });
      toast.success(`${isSurvey ? 'Questionnaire' : 'Assessment'} created!`);
      setModalOpen(false);
      setForm({
        ...form,
        title: '',
        description: '',
        questions: [blankQuestion()],
      });
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const viewSubmissions = async (item) => {
    try {
      const { data } = await api.get(`/assessments/${item._id}/submissions`);
      setSubmissionsModal({ title: item.title, submissions: data.submissions || [] });
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/assessments/${id}`);
      toast.success('Deleted.');
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const updateQuestion = (idx, patch) => {
    setForm((f) => ({
      ...f,
      questions: f.questions.map((q, i) => (i === idx ? { ...q, ...patch } : q)),
    }));
  };

  return (
    <div>
      <PageHeader
        title={isSurvey ? 'Questionnaire Management' : 'Assessment Management'}
        description={
          isSurvey
            ? 'Create MCQ, True/False, and short-answer questionnaires with submission deadlines.'
            : 'Build timed subject-wise MCQ assessments with automatic score calculation.'
        }
        actions={
          <button type="button" onClick={() => setModalOpen(true)} className="btn-orange !py-2.5 !px-5 text-xs">
            <Plus className="h-4 w-4" /> Create {isSurvey ? 'Questionnaire' : 'Assessment'}
          </button>
        }
      />

      {loading ? (
        <LoadingState label="Loading items..." />
      ) : items.length === 0 ? (
        <EmptyState
          icon={ClipboardCheck}
          title={`No ${isSurvey ? 'questionnaires' : 'assessments'} created yet`}
          description="Click the button above to build your first question set."
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {items.map((a) => (
            <div key={a._id} className="dash-card flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-center justify-between">
                  <Badge tone={a.status === 'published' ? 'emerald' : 'slate'} className="capitalize">
                    {a.status}
                  </Badge>
                  <span className="text-xs text-slate-500">
                    Due {new Date(a.deadline).toLocaleDateString()}
                  </span>
                </div>
                <h3 className="mt-2.5 text-base font-bold text-slate-900">{a.title}</h3>
                <p className="text-xs font-semibold text-indigo-600">{a.course?.title}</p>
                <div className="mt-3 flex flex-wrap gap-3 text-xs text-slate-600">
                  <span>{a.questionCount} questions</span>
                  <span>• {a.computedTotalMarks} marks</span>
                  <span>• {a.submissionCount} submissions</span>
                  <span>• Avg {a.averageScore}%</span>
                </div>
              </div>
              <div className="flex gap-2 border-t border-slate-100 pt-3">
                <button type="button" onClick={() => viewSubmissions(a)} className="btn-secondary flex-1 !py-1.5 text-xs">
                  <Eye className="h-3.5 w-3.5" /> Submissions
                </button>
                <button type="button" onClick={() => handleDelete(a._id)} className="btn-secondary !py-1.5 !px-3 text-xs text-rose-600">
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Creation Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={`New ${isSurvey ? 'Questionnaire' : 'Assessment'}`}
        maxWidth="max-w-3xl"
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="dash-label">Title</label>
              <input
                required
                type="text"
                value={form.title}
                onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                className="dash-input"
              />
            </div>
            <div>
              <label className="dash-label">Related Course</label>
              <select
                required
                value={form.course}
                onChange={(e) => {
                  const chosen = courses.find((c) => c._id === e.target.value);
                  setForm((f) => ({
                    ...f,
                    course: e.target.value,
                    subject: f.subject || chosen?.subject || chosen?.category || '',
                  }));
                }}
                className="dash-input"
              >
                <option value="">Select course...</option>
                {courses.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.title}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-4">
            <div>
              <label className="dash-label">Subject</label>
              <input
                required
                type="text"
                value={form.subject}
                onChange={(e) => setForm((f) => ({ ...f, subject: e.target.value }))}
                className="dash-input"
              />
            </div>
            <div>
              <label className="dash-label">Duration (min)</label>
              <input
                type="number"
                min={1}
                value={form.durationMinutes}
                onChange={(e) => setForm((f) => ({ ...f, durationMinutes: Number(e.target.value) }))}
                className="dash-input"
              />
            </div>
            <div>
              <label className="dash-label">Max Attempts</label>
              <input
                type="number"
                min={1}
                value={form.maxAttempts}
                onChange={(e) => setForm((f) => ({ ...f, maxAttempts: Number(e.target.value) }))}
                className="dash-input"
              />
            </div>
            <div>
              <label className="dash-label">Deadline</label>
              <input
                required
                type="date"
                value={form.deadline}
                onChange={(e) => setForm((f) => ({ ...f, deadline: e.target.value }))}
                className="dash-input"
              />
            </div>
          </div>

          <div className="space-y-3 border-t border-slate-100 pt-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">Questions ({form.questions.length})</h3>
              <button
                type="button"
                onClick={() => setForm((f) => ({ ...f, questions: [...f.questions, blankQuestion()] }))}
                className="btn-secondary !py-1.5 text-xs"
              >
                + Add Question
              </button>
            </div>

            {form.questions.map((q, idx) => (
              <div key={idx} className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-700">Question {idx + 1}</span>
                  <div className="flex items-center gap-2">
                    <select
                      value={q.questionType}
                      onChange={(e) => updateQuestion(idx, { questionType: e.target.value })}
                      className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs"
                    >
                      <option value="mcq">Multiple Choice</option>
                      <option value="true_false">True / False</option>
                      {isSurvey && <option value="short_answer">Short Answer</option>}
                    </select>
                    <input
                      type="number"
                      min={1}
                      value={q.marks}
                      onChange={(e) => updateQuestion(idx, { marks: Number(e.target.value) })}
                      className="w-16 rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs"
                      title="Marks"
                    />
                    {form.questions.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          setForm((f) => ({ ...f, questions: f.questions.filter((_, i) => i !== idx) }))
                        }
                        className="text-rose-500"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>
                <input
                  required
                  type="text"
                  placeholder="Enter question text..."
                  value={q.questionText}
                  onChange={(e) => updateQuestion(idx, { questionText: e.target.value })}
                  className="dash-input"
                />
                {q.questionType === 'mcq' && (
                  <div className="grid gap-2 sm:grid-cols-2">
                    {q.options.map((opt, optIdx) => (
                      <div key={optIdx} className="flex items-center gap-2">
                        <input
                          type="radio"
                          name={`correct-${idx}`}
                          checked={q.correctOptionIndex === optIdx}
                          onChange={() => updateQuestion(idx, { correctOptionIndex: optIdx })}
                        />
                        <input
                          required
                          type="text"
                          placeholder={`Option ${String.fromCharCode(65 + optIdx)}`}
                          value={opt}
                          onChange={(e) => {
                            const nextOpts = [...q.options];
                            nextOpts[optIdx] = e.target.value;
                            updateQuestion(idx, { options: nextOpts });
                          }}
                          className="dash-input !py-1.5 text-xs"
                        />
                      </div>
                    ))}
                  </div>
                )}
                {q.questionType === 'true_false' && (
                  <div className="flex gap-4 text-xs font-semibold">
                    <label className="flex items-center gap-1.5">
                      <input
                        type="radio"
                        name={`tf-${idx}`}
                        checked={q.correctOptionIndex === 0}
                        onChange={() => updateQuestion(idx, { correctOptionIndex: 0 })}
                      />
                      True (Correct)
                    </label>
                    <label className="flex items-center gap-1.5">
                      <input
                        type="radio"
                        name={`tf-${idx}`}
                        checked={q.correctOptionIndex === 1}
                        onChange={() => updateQuestion(idx, { correctOptionIndex: 1 })}
                      />
                      False (Correct)
                    </label>
                  </div>
                )}
              </div>
            ))}
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="btn-emerald">
              {saving ? 'Publishing...' : 'Save & Publish'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Submissions Modal */}
      <Modal
        open={Boolean(submissionsModal)}
        onClose={() => setSubmissionsModal(null)}
        title={`Submissions — ${submissionsModal?.title || ''}`}
      >
        {submissionsModal?.submissions?.length === 0 ? (
          <p className="py-6 text-center text-sm text-slate-500">No submissions recorded yet.</p>
        ) : (
          <div className="space-y-3">
            {submissionsModal?.submissions?.map((s) => (
              <div key={s._id} className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3 text-sm">
                <div>
                  <p className="font-bold text-slate-900">{s.trainee?.fullName}</p>
                  <p className="text-xs text-slate-500">
                    Attempt #{s.attemptNumber} • {new Date(s.submittedAt).toLocaleString()}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-extrabold text-slate-900">{s.percentage}%</p>
                  <Badge tone={s.passed ? 'emerald' : s.status === 'pending_review' ? 'orange' : 'rose'}>
                    {s.status === 'pending_review' ? 'Review Pending' : s.passed ? 'Passed' : 'Failed'}
                  </Badge>
                </div>
              </div>
            ))}
          </div>
        )}
      </Modal>
    </div>
  );
}
