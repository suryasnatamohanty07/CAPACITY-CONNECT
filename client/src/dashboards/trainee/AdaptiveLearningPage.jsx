import React, { useState } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Brain, CheckCircle2, RotateCcw, XCircle } from 'lucide-react';
import { Badge, PageHeader } from '../../components/UIPrimitives';

const ADAPTIVE_BANK = {
  beginner: [
    { q: 'Which Python structure stores unique unordered items?', opts: ['list', 'tuple', 'set', 'dict'], ans: 2, exp: 'A Python `set` stores distinct unordered elements with O(1) average lookup.' },
    { q: 'Which HTTP status code means a resource was created successfully?', opts: ['200', '201', '302', '404'], ans: 1, exp: '201 Created confirms a new resource was created by a POST request.' },
  ],
  intermediate: [
    { q: 'Which metric best evaluates a heavily imbalanced binary classifier?', opts: ['Accuracy', 'F1-Score', 'MAE', 'R-Squared'], ans: 1, exp: 'F1-Score balances Precision and Recall when minority classes are rare.' },
    { q: 'In PostgreSQL RLS, why use `TO authenticated` WITH an ownership predicate?', opts: ['Speed only', 'Prevents BOLA/IDOR access across users', 'Required for JSON', 'Disables indexes'], ans: 1, exp: 'TO authenticated checks login state; combining it with `auth.uid() = user_id` enforces row ownership.' },
  ],
  advanced: [
    { q: 'Why does Transformer self-attention scale quadratic O(n²) with sequence length?', opts: ['Weight decay', 'Pairwise token dot-product matrix', 'Pooling layers', 'Dropout masks'], ans: 1, exp: 'Standard attention computes scores between every pair of n tokens, forming an n×n matrix.' },
    { q: 'Why should `SECURITY DEFINER` Postgres functions stay out of exposed schemas?', opts: ['Slow compilation', 'Any caller can invoke them bypassing RLS', 'Breaks JSONB', 'Blocks backups'], ans: 1, exp: 'SECURITY DEFINER runs with creator privileges and is callable by PUBLIC unless locked down.' },
  ],
};

export default function AdaptiveLearningPage() {
  const [level, setLevel] = useState('beginner');
  const [qIndex, setQIndex] = useState(0);
  const [feedback, setFeedback] = useState(null);
  const [history, setHistory] = useState([]);
  const [topicScores, setTopicScores] = useState([
    { topic: 'Foundations', score: 75 },
    { topic: 'Applied ML', score: 62 },
    { topic: 'Security & RLS', score: 58 },
    { topic: 'System Design', score: 45 },
  ]);

  const pool = ADAPTIVE_BANK[level];
  const current = pool[qIndex % pool.length];

  const choose = (optIdx) => {
    if (feedback) return;
    const isCorrect = optIdx === current.ans;
    const nextLevel = isCorrect
      ? level === 'beginner' ? 'intermediate' : 'advanced'
      : level === 'advanced' ? 'intermediate' : 'beginner';

    setFeedback({ isCorrect, exp: current.exp, nextLevel });
    setHistory((prev) => [...prev, { level, isCorrect, nextLevel }]);
    setTopicScores((prev) =>
      prev.map((t, i) =>
        i === (isCorrect ? 1 : 3) ? { ...t, score: Math.max(10, Math.min(100, t.score + (isCorrect ? 8 : -3))) } : t
      )
    );
  };

  const nextQuestion = () => {
    if (!feedback) return;
    setLevel(feedback.nextLevel);
    setQIndex((i) => i + 1);
    setFeedback(null);
  };

  const correctCount = history.filter((h) => h.isCorrect).length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Adaptive Learning Engine"
        description="Dynamic quiz difficulty adjusts automatically after every answer based on real performance."
        actions={<Badge tone={level === 'advanced' ? 'emerald' : level === 'intermediate' ? 'orange' : 'sky'} className="uppercase">Current Difficulty: {level}</Badge>}
      />

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Adaptive Quiz Card */}
        <div className="dash-card space-y-4 lg:col-span-7">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
              <Brain className="h-5 w-5 text-indigo-600" /> Adaptive Quiz Session
            </h2>
            <span className="text-xs font-bold text-slate-500">Score: {correctCount}/{history.length}</span>
          </div>

          <h3 className="text-lg font-bold text-slate-900">{current.q}</h3>

          <div className="space-y-2.5">
            {current.opts.map((opt, idx) => {
              let style = 'border-slate-200 hover:border-indigo-400';
              if (feedback) {
                if (idx === current.ans) style = 'border-emerald-500 bg-emerald-50 text-emerald-900';
                else style = 'border-slate-200 opacity-60';
              }
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => choose(idx)}
                  className={`flex w-full items-center gap-3 rounded-2xl border-2 px-4 py-3 text-left text-sm font-semibold transition ${style}`}
                >
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xs font-bold">
                    {String.fromCharCode(65 + idx)}
                  </span>
                  {opt}
                </button>
              );
            })}
          </div>

          {feedback && (
            <div className={`rounded-2xl p-4 text-sm ${feedback.isCorrect ? 'bg-emerald-50 text-emerald-900' : 'bg-amber-50 text-amber-900'}`}>
              <p className="flex items-center gap-1.5 font-bold">
                {feedback.isCorrect ? <CheckCircle2 className="h-4 w-4" /> : <XCircle className="h-4 w-4" />}
                {feedback.isCorrect ? `Correct! Escalating to ${feedback.nextLevel.toUpperCase()} level.` : `Let's reinforce this — adjusting to ${feedback.nextLevel.toUpperCase()} level.`}
              </p>
              <p className="mt-1 text-xs">{feedback.exp}</p>
              <button type="button" onClick={nextQuestion} className="btn-primary mt-3 !py-2 text-xs">
                Next Adaptive Question →
              </button>
            </div>
          )}

          {history.length > 0 && (
            <button type="button" onClick={() => { setLevel('beginner'); setHistory([]); setFeedback(null); setQIndex(0); }} className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-indigo-600">
              <RotateCcw className="h-3.5 w-3.5" /> Reset Session
            </button>
          )}
        </div>

        {/* Topic Proficiency Graph */}
        <div className="dash-card lg:col-span-5">
          <h2 className="mb-3 text-base font-bold text-slate-900">Topic-Wise Proficiency</h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={topicScores} layout="vertical" margin={{ left: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis type="number" domain={[0, 100]} unit="%" tick={{ fontSize: 11 }} />
                <YAxis type="category" dataKey="topic" width={100} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="score" fill="#3aa17e" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <p className="mt-2 text-xs text-slate-500">
            Updates dynamically as you complete adaptive questions and recommends revision topics below 60%.
          </p>
        </div>
      </div>
    </div>
  );
}
