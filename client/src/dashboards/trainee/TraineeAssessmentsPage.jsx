import React, { useEffect, useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Clock,
  Flag,
  PlayCircle,
  XCircle,
} from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { Badge, EmptyState, LoadingState, Modal, PageHeader } from '../../components/UIPrimitives';

export default function TraineeAssessmentsPage() {
  const toast = useToast();
  const [assessments, setAssessments] = useState([]);
  const [filterMode, setFilterMode] = useState('enrolled'); // enrolled | all
  const [loading, setLoading] = useState(true);
  const [selectedForIntro, setSelectedForIntro] = useState(null);

  // Active exam runner state
  const [activeExam, setActiveExam] = useState(null); // { assessment, questions, submissionId }
  const [answers, setAnswers] = useState([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [resultModal, setResultModal] = useState(null);
  const [savingDraft, setSavingDraft] = useState(false);

  const answersRef = useRef(answers);
  const elapsedRef = useRef(elapsedSeconds);
  answersRef.current = answers;
  elapsedRef.current = elapsedSeconds;

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/assessments');
      setAssessments(data.assessments || []);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  // Countdown timer & auto-save
  useEffect(() => {
    if (!activeExam) return;
    const timer = setInterval(() => {
      setElapsedSeconds((e) => e + 1);
      setSecondsLeft((s) => {
        if (s <= 1) {
          clearInterval(timer);
          handleSubmitExam(true);
          return 0;
        }
        return s - 1;
      });
    }, 1000);

    const autosave = setInterval(() => {
      autoSave();
    }, 20000);

    return () => {
      clearInterval(timer);
      clearInterval(autosave);
    };
  }, [activeExam?.submissionId]);

  const startAssessment = async (asm) => {
    try {
      const { data } = await api.post(`/assessments/${asm._id}/start`);
      const qs = data.questions || [];
      const existingAns = data.submission?.answers || [];
      const mapped = qs.map((q) => {
        const found = existingAns.find((a) => String(a.question) === String(q._id));
        return (
          found || {
            question: q._id,
            selectedOptionIndex: null,
            textAnswer: '',
            markedForReview: false,
          }
        );
      });
      setAnswers(mapped);
      setCurrentIdx(0);
      setSecondsLeft((data.assessment.durationMinutes || 20) * 60);
      setElapsedSeconds(data.submission?.timeSpentSeconds || 0);
      setActiveExam({
        assessment: data.assessment,
        questions: qs,
        submissionId: data.submission._id,
      });
      setSelectedForIntro(null);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const autoSave = async () => {
    if (!activeExam) return;
    setSavingDraft(true);
    try {
      await api.put(`/assessments/submissions/${activeExam.submissionId}/save`, {
        answers: answersRef.current,
        timeSpentSeconds: elapsedRef.current,
      });
    } catch (_) {
    } finally {
      setSavingDraft(false);
    }
  };

  const updateAnswer = (qId, patch) => {
    setAnswers((prev) =>
      prev.map((a) => (String(a.question) === String(qId) ? { ...a, ...patch } : a))
    );
  };

  const handleSubmitExam = async (auto = false) => {
    if (!activeExam || submitting) return;
    setSubmitting(true);
    try {
      const { data } = await api.post(`/assessments/submissions/${activeExam.submissionId}/submit`, {
        answers: answersRef.current,
        timeSpentSeconds: elapsedRef.current,
      });
      setResultModal({ title: activeExam.assessment.title, ...data.result });
      setActiveExam(null);
      toast.success(auto ? 'Time up! Assessment auto-submitted.' : data.message);
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const formatTimer = (sec) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  // ================= LIVE EXAM PLAYER VIEW =================
  if (activeExam) {
    const q = activeExam.questions[currentIdx];
    const currentAns = answers.find((a) => String(a.question) === String(q?._id)) || {};

    return (
      <div className="space-y-5">
        {/* Header bar */}
        <div className="bg-chalk-grid flex flex-wrap items-center justify-between gap-4 rounded-2xl p-5 text-white shadow-card">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#5ee3b4]">
              {activeExam.assessment.subject} • {activeExam.assessment.kind}
            </p>
            <h1 className="text-lg font-extrabold">{activeExam.assessment.title}</h1>
          </div>
          <div className="flex items-center gap-3">
            {savingDraft && <span className="text-xs text-slate-300">Auto-saving...</span>}
            <div
              className={`flex items-center gap-2 rounded-xl px-4 py-2 font-mono text-base font-bold ${
                secondsLeft < 120 ? 'bg-rose-600 text-white' : 'bg-[#f58a1f] text-white'
              }`}
            >
              <Clock className="h-4 w-4" /> {formatTimer(secondsLeft)}
            </div>
            <button
              type="button"
              disabled={submitting}
              onClick={() => handleSubmitExam(false)}
              className="btn-emerald"
            >
              {submitting ? 'Submitting...' : 'Submit Test'}
            </button>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          {/* Question Card */}
          <div className="dash-card lg:col-span-8">
            <div className="mb-4 flex items-center justify-between">
              <Badge tone="indigo">
                Question {currentIdx + 1} of {activeExam.questions.length}
              </Badge>
              <span className="text-xs font-bold text-slate-500">{q?.marks || 1} Marks</span>
            </div>

            <h2 className="text-lg font-bold leading-snug text-slate-900">{q?.questionText}</h2>

            <div className="mt-6 space-y-3">
              {q?.questionType === 'short_answer' ? (
                <textarea
                  rows={5}
                  value={currentAns.textAnswer || ''}
                  onChange={(e) => updateAnswer(q._id, { textAnswer: e.target.value })}
                  placeholder="Type your answer here..."
                  className="dash-input"
                />
              ) : (
                (q?.options || []).map((opt, optIdx) => {
                  const selected = currentAns.selectedOptionIndex === optIdx;
                  return (
                    <button
                      key={optIdx}
                      type="button"
                      onClick={() => updateAnswer(q._id, { selectedOptionIndex: optIdx })}
                      className={`flex w-full items-center gap-3 rounded-2xl border-2 px-4 py-3.5 text-left text-sm font-semibold transition ${
                        selected
                          ? 'border-indigo-600 bg-indigo-50 text-indigo-900'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                      }`}
                    >
                      <span
                        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                          selected ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {String.fromCharCode(65 + optIdx)}
                      </span>
                      <span>{opt}</span>
                    </button>
                  );
                })
              )}
            </div>

            <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-5">
              <button
                type="button"
                onClick={() =>
                  updateAnswer(q._id, { markedForReview: !currentAns.markedForReview })
                }
                className={`btn-secondary !py-2 text-xs ${
                  currentAns.markedForReview ? '!border-amber-400 !bg-amber-50 !text-amber-800' : ''
                }`}
              >
                <Flag className="h-3.5 w-3.5" />
                {currentAns.markedForReview ? 'Unmark Review' : 'Mark for Review'}
              </button>

              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={currentIdx === 0}
                  onClick={() => {
                    autoSave();
                    setCurrentIdx((i) => Math.max(0, i - 1));
                  }}
                  className="btn-secondary"
                >
                  <ChevronLeft className="h-4 w-4" /> Prev
                </button>
                <button
                  type="button"
                  disabled={currentIdx >= activeExam.questions.length - 1}
                  onClick={() => {
                    autoSave();
                    setCurrentIdx((i) => Math.min(activeExam.questions.length - 1, i + 1));
                  }}
                  className="btn-primary"
                >
                  Next <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Question Palette */}
          <div className="dash-card lg:col-span-4">
            <h3 className="text-sm font-bold text-slate-900">Question Palette</h3>
            <div className="mt-4 grid grid-cols-5 gap-2">
              {activeExam.questions.map((item, idx) => {
                const a = answers.find((x) => String(x.question) === String(item._id)) || {};
                const answered =
                  item.questionType === 'short_answer'
                    ? Boolean(a.textAnswer?.trim())
                    : a.selectedOptionIndex !== null && a.selectedOptionIndex !== undefined;
                const cls =
                  idx === currentIdx
                    ? 'ring-2 ring-indigo-600 ring-offset-2 '
                    : '';
                const bg = a.markedForReview
                  ? 'bg-[#f58a1f] text-white'
                  : answered
                    ? 'bg-[#3aa17e] text-white'
                    : 'bg-slate-100 text-slate-700';
                return (
                  <button
                    key={item._id}
                    type="button"
                    onClick={() => setCurrentIdx(idx)}
                    className={`h-10 rounded-xl text-sm font-bold transition ${bg} ${cls}`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>
            <div className="mt-5 space-y-2 border-t border-slate-100 pt-4 text-xs text-slate-600">
              <div className="flex items-center gap-2">
                <span className="h-3 w-3 rounded bg-[#3aa17e]" /> Answered
              </div>
              <div className="flex items-center gap-2">
                <span className="h-3 w-3 rounded bg-[#f58a1f]" /> Marked for review
              </div>
              <div className="flex items-center gap-2">
                <span className="h-3 w-3 rounded bg-slate-200" /> Not answered
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ================= ASSESSMENTS LIST =================
  if (loading) return <LoadingState label="Loading assessments..." />;

  const enrolledCount = assessments.filter((a) => a.isEnrolled).length;
  const visibleAssessments =
    filterMode === 'enrolled' ? assessments.filter((a) => a.isEnrolled) : assessments;

  return (
    <div>
      <PageHeader
        title="Assessments & Questionnaires"
        description="Complete timed MCQ tests with auto-save and instant server-side scoring saved directly to Supabase."
        actions={
          <div className="flex rounded-xl border border-slate-200 bg-white p-1 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setFilterMode('enrolled')}
              className={`rounded-lg px-3 py-1.5 transition ${
                filterMode === 'enrolled' ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              Enrolled ({enrolledCount})
            </button>
            <button
              type="button"
              onClick={() => setFilterMode('all')}
              className={`rounded-lg px-3 py-1.5 transition ${
                filterMode === 'all' ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              All ({assessments.length})
            </button>
          </div>
        }
      />

      {visibleAssessments.length === 0 ? (
        <EmptyState
          icon={ClipboardCheck}
          title={filterMode === 'enrolled' ? 'No assessments for enrolled courses' : 'No published assessments yet'}
          description={
            filterMode === 'enrolled'
              ? 'Enroll in a course from Training Marketplace or switch to "All" to preview upcoming tests.'
              : 'Check back once trainers publish upcoming assessments.'
          }
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {visibleAssessments.map((asm) => {
            const expired = new Date(asm.deadline) < new Date();
            const outOfAttempts = asm.myAttemptsCount >= asm.maxAttempts;
            const notEnrolled = asm.isEnrolled === false;
            return (
              <div key={asm._id} className="dash-card flex flex-col justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <Badge tone={asm.kind === 'questionnaire' ? 'sky' : 'indigo'} className="capitalize">
                        {asm.kind}
                      </Badge>
                      {notEnrolled && <Badge tone="slate">Not Enrolled</Badge>}
                    </div>
                    {asm.bestScore !== null && (
                      <Badge tone={asm.bestScore >= asm.passPercentage ? 'emerald' : 'rose'}>
                        Best: {asm.bestScore}%
                      </Badge>
                    )}
                  </div>
                  <h3 className="mt-3 text-base font-bold text-slate-900">{asm.title}</h3>
                  <p className="mt-1 text-xs font-semibold text-[#2f9e73]">{asm.course?.title}</p>
                  <div className="mt-3 grid grid-cols-2 gap-2 text-xs text-slate-600">
                    <span>Duration: <strong>{asm.durationMinutes} min</strong></span>
                    <span>Questions: <strong>{asm.questionCount}</strong></span>
                    <span>Marks: <strong>{asm.computedTotalMarks}</strong></span>
                    <span>
                      Attempts: <strong>{asm.myAttemptsCount}/{asm.maxAttempts}</strong>
                    </span>
                  </div>
                  <p className="mt-2 text-xs text-slate-500">
                    Deadline: {new Date(asm.deadline).toLocaleDateString()}
                  </p>
                </div>

                {notEnrolled ? (
                  <Link
                    to={`/trainee/courses/${asm.courseId || asm.course?._id}`}
                    className="btn-secondary w-full !py-2.5"
                  >
                    <BookOpen className="h-4 w-4" /> Enroll in Course First
                  </Link>
                ) : (
                  <button
                    type="button"
                    disabled={expired || (outOfAttempts && !asm.inProgressAttemptId)}
                    onClick={() => setSelectedForIntro(asm)}
                    className={expired || (outOfAttempts && !asm.inProgressAttemptId) ? 'btn-secondary w-full' : 'btn-orange w-full !py-2.5'}
                  >
                    <PlayCircle className="h-4 w-4" />
                    {expired
                      ? 'Deadline Passed'
                      : asm.inProgressAttemptId
                        ? 'Resume Attempt'
                        : outOfAttempts
                          ? 'Max Attempts Reached'
                          : 'Start Assessment'}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Instructions modal */}
      <Modal
        open={Boolean(selectedForIntro)}
        onClose={() => setSelectedForIntro(null)}
        title={selectedForIntro?.title || 'Instructions'}
      >
        {selectedForIntro && (
          <div className="space-y-4">
            <p className="text-sm text-slate-600">{selectedForIntro.instructions}</p>
            <div className="grid grid-cols-2 gap-3 rounded-2xl bg-slate-50 p-4 text-sm">
              <div>
                <p className="text-xs text-slate-500">Duration</p>
                <p className="font-bold text-slate-900">{selectedForIntro.durationMinutes} minutes</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Pass Percentage</p>
                <p className="font-bold text-slate-900">{selectedForIntro.passPercentage}%</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Total Marks</p>
                <p className="font-bold text-slate-900">{selectedForIntro.computedTotalMarks}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Remaining Attempts</p>
                <p className="font-bold text-slate-900">
                  {Math.max(0, selectedForIntro.maxAttempts - selectedForIntro.myAttemptsCount)}
                </p>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setSelectedForIntro(null)} className="btn-secondary">
                Cancel
              </button>
              <button type="button" onClick={() => startAssessment(selectedForIntro)} className="btn-emerald">
                Begin Now
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Result breakdown modal */}
      <Modal
        open={Boolean(resultModal)}
        onClose={() => setResultModal(null)}
        title="Assessment Result Summary"
      >
        {resultModal && (
          <div className="space-y-5 text-center">
            {resultModal.needsManualReview ? (
              <Clock className="mx-auto h-14 w-14 text-[#f58a1f]" />
            ) : resultModal.passed ? (
              <CheckCircle2 className="mx-auto h-14 w-14 text-[#3aa17e]" />
            ) : (
              <XCircle className="mx-auto h-14 w-14 text-rose-500" />
            )}
            <div>
              <h3 className="text-xl font-extrabold text-slate-900">{resultModal.title}</h3>
              <p className="mt-1 text-sm font-semibold text-slate-600">
                {resultModal.needsManualReview
                  ? 'Submitted for trainer evaluation (contains short-answer items).'
                  : resultModal.passed
                    ? 'Congratulations — You Passed!'
                    : 'Not passed yet — review and try again.'}
              </p>
            </div>

            {!resultModal.needsManualReview && (
              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="rounded-xl bg-slate-50 p-3">
                  <p className="text-xl font-extrabold text-slate-900">{resultModal.percentage}%</p>
                  <p className="text-xs text-slate-500">Score</p>
                </div>
                <div className="rounded-xl bg-emerald-50 p-3">
                  <p className="text-xl font-extrabold text-emerald-700">{resultModal.correctCount}</p>
                  <p className="text-xs text-emerald-700">Correct</p>
                </div>
                <div className="rounded-xl bg-rose-50 p-3">
                  <p className="text-xl font-extrabold text-rose-600">{resultModal.incorrectCount}</p>
                  <p className="text-xs text-rose-600">Incorrect</p>
                </div>
              </div>
            )}

            <p className="text-xs text-slate-500">
              Total Questions: {resultModal.totalQuestions} • Unanswered: {resultModal.unansweredCount} • Marks:{' '}
              {resultModal.obtainedMarks}/{resultModal.totalMarks}
            </p>
            <button type="button" onClick={() => setResultModal(null)} className="btn-primary">
              Done
            </button>
          </div>
        )}
      </Modal>
    </div>
  );
}
