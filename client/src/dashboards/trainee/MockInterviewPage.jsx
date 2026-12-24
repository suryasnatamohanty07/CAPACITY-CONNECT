import React, { useState } from 'react';
import { Mic, RotateCcw, Send, Sparkles, Info } from 'lucide-react';
import { invokeAI, INTERVIEW_QUESTION_BANK } from '../../services/aiService';
import { useLanguage } from '../../context/LanguageContext';
import { Badge, PageHeader } from '../../components/UIPrimitives';

export default function MockInterviewPage() {
  const { language } = useLanguage();
  const [role, setRole] = useState('AI Engineer');
  const [difficulty, setDifficulty] = useState('Intermediate');
  const [started, setStarted] = useState(false);
  const [qIdx, setQIdx] = useState(0);
  const [answer, setAnswer] = useState('');
  const [history, setHistory] = useState([]);
  const [aiNotice, setAiNotice] = useState('');
  const [evaluating, setEvaluating] = useState(false);

  const questions = INTERVIEW_QUESTION_BANK[role] || INTERVIEW_QUESTION_BANK['AI Engineer'];
  const currentQ = questions[qIdx];

  const startSession = () => {
    setStarted(true);
    setQIdx(0);
    setHistory([]);
    setAnswer('');
    setAiNotice('');
  };

  const evaluateAnswer = async () => {
    if (!answer.trim()) return;
    setEvaluating(true);
    setAiNotice('');
    const resp = await invokeAI(
      'interview',
      { mode: 'evaluate', role, difficulty, question: currentQ, answer },
      language
    );
    setEvaluating(false);

    const wordCount = answer.trim().split(/\s+/).length;
    const rubric = {
      relevance: Math.min(10, Math.max(5, Math.round(wordCount / 5))),
      communication: Math.min(10, wordCount >= 18 ? 8 : 6),
      technical: Math.min(10, /metric|f1|sql|jwt|rls|hook|docker|pod|hash|bcrypt|pca|overfit/i.test(answer) ? 9 : 6),
      problemSolving: Math.min(10, /because|tradeoff|example|first|then|mitigat/i.test(answer) ? 8 : 6),
    };

    if (!resp.configured) {
      setAiNotice(resp.message || 'AI API key not configured; showing text-structure rubric only.');
    }

    setHistory((prev) => [
      ...prev,
      {
        question: currentQ,
        answer,
        aiFeedback: resp.configured ? resp.text : null,
        rubric,
      },
    ]);
    setAnswer('');
    if (qIdx < questions.length - 1) setQIdx((i) => i + 1);
  };

  const done = started && history.length === questions.length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="AI Mock Interview Simulator"
        description="Practice role-specific technical questions and receive structured feedback on relevance, communication, and problem-solving."
      />

      <div className="flex items-start gap-2.5 rounded-2xl border border-sky-200 bg-sky-50 px-4 py-3 text-xs font-medium text-sky-900">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-sky-600" />
        <span>
          Evaluates written answer content, technical accuracy, clarity, and structure only. Does <strong>not</strong> assess emotions or personality from facial appearance.
        </span>
      </div>

      {!started ? (
        <div className="dash-card max-w-xl space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="dash-label">Target Role</label>
              <select value={role} onChange={(e) => setRole(e.target.value)} className="dash-input">
                {Object.keys(INTERVIEW_QUESTION_BANK).map((r) => <option key={r} value={r}>{r}</option>)}
              </select>
            </div>
            <div>
              <label className="dash-label">Difficulty</label>
              <select value={difficulty} onChange={(e) => setDifficulty(e.target.value)} className="dash-input">
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
              </select>
            </div>
          </div>
          <button type="button" onClick={startSession} className="btn-orange w-full">
            <Mic className="h-4 w-4" /> Start Mock Interview ({questions.length} Questions)
          </button>
        </div>
      ) : (
        <div className="space-y-5">
          {aiNotice && (
            <div className="rounded-2xl border border-amber-200 bg-amber-50 p-3.5 text-xs font-medium text-amber-900">
              {aiNotice}
            </div>
          )}

          {!done ? (
            <div className="dash-card space-y-4">
              <div className="flex items-center justify-between">
                <Badge tone="indigo">Question {qIdx + 1} of {questions.length}</Badge>
                <Badge tone="orange">{role} • {difficulty}</Badge>
              </div>
              <h2 className="text-lg font-bold text-slate-900">{currentQ}</h2>
              <textarea
                rows={5}
                value={answer}
                onChange={(e) => setAnswer(e.target.value)}
                placeholder="Write a structured, concise answer covering key technical tradeoffs..."
                className="dash-input"
              />
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setStarted(false)} className="btn-secondary">
                  <RotateCcw className="h-4 w-4" /> Reset
                </button>
                <button type="button" disabled={evaluating || !answer.trim()} onClick={evaluateAnswer} className="btn-emerald">
                  <Send className="h-4 w-4" /> {evaluating ? 'Evaluating...' : 'Submit Answer'}
                </button>
              </div>
            </div>
          ) : (
            <div className="dash-card bg-emerald-50/40 text-center">
              <Sparkles className="mx-auto h-10 w-10 text-[#2f9e73]" />
              <h2 className="mt-2 text-xl font-extrabold text-slate-900">Interview Round Complete!</h2>
              <p className="mt-1 text-sm text-slate-600">Review your per-question feedback and rubric below.</p>
              <button type="button" onClick={startSession} className="btn-primary mt-4">
                Practice Again
              </button>
            </div>
          )}

          {history.map((h, i) => (
            <div key={i} className="dash-card space-y-3">
              <p className="text-xs font-bold uppercase text-indigo-600">Q{i + 1}: {h.question}</p>
              <p className="rounded-xl bg-slate-50 p-3 text-sm text-slate-700">{h.answer}</p>
              {h.aiFeedback ? (
                <div className="rounded-xl border border-indigo-200 bg-indigo-50/60 p-3 text-sm whitespace-pre-wrap text-slate-800">
                  {h.aiFeedback}
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 text-center text-xs">
                  <div className="rounded-xl bg-emerald-50 p-2.5"><strong className="text-lg text-emerald-700">{h.rubric.technical}/10</strong><p>Technical</p></div>
                  <div className="rounded-xl bg-sky-50 p-2.5"><strong className="text-lg text-sky-700">{h.rubric.relevance}/10</strong><p>Relevance</p></div>
                  <div className="rounded-xl bg-indigo-50 p-2.5"><strong className="text-lg text-indigo-700">{h.rubric.communication}/10</strong><p>Clarity</p></div>
                  <div className="rounded-xl bg-amber-50 p-2.5"><strong className="text-lg text-amber-800">{h.rubric.problemSolving}/10</strong><p>Problem Solving</p></div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
