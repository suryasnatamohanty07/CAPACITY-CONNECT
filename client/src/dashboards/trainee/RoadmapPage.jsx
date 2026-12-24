import React, { useState } from 'react';
import { CheckCircle2, Circle, Map, Sparkles } from 'lucide-react';
import { invokeAI, ROLE_BENCHMARKS } from '../../services/aiService';
import { useLanguage } from '../../context/LanguageContext';
import { Badge, PageHeader } from '../../components/UIPrimitives';

const DEFAULT_MILESTONES = {
  'AI Engineer': [
    { id: 'rm-1', level: 'beginner', week: 1, title: 'Python Data Structures & NumPy Foundations', done: true },
    { id: 'rm-2', level: 'beginner', week: 2, title: 'Statistics, Probability & Evaluation Metrics', done: true },
    { id: 'rm-3', level: 'intermediate', week: 3, title: 'Supervised Learning Pipelines & Cross-Validation', done: false },
    { id: 'rm-4', level: 'intermediate', week: 4, title: 'Feature Engineering & Imbalanced Datasets', done: false },
    { id: 'rm-5', level: 'advanced', week: 5, title: 'Deep Learning, Transformers & NLP Systems', done: false },
    { id: 'rm-6', level: 'advanced', week: 6, title: 'Capstone Deployment & Responsible AI Audit', done: false },
  ],
  'Full-Stack Developer': [
    { id: 'fs-1', level: 'beginner', week: 1, title: 'Semantic HTML, Responsive Tailwind & Accessibility', done: true },
    { id: 'fs-2', level: 'beginner', week: 2, title: 'Modern JavaScript & Async API Fetching', done: false },
    { id: 'fs-3', level: 'intermediate', week: 3, title: 'React Architecture, Routing & State Contexts', done: false },
    { id: 'fs-4', level: 'intermediate', week: 4, title: 'Supabase PostgreSQL Schemas & RLS Policies', done: false },
    { id: 'fs-5', level: 'advanced', week: 5, title: 'Edge Functions, Caching & Security Hardening', done: false },
    { id: 'fs-6', level: 'advanced', week: 6, title: 'Production CI/CD Deployment on Vercel', done: false },
  ],
};

export default function RoadmapPage() {
  const { language } = useLanguage();
  const [role, setRole] = useState('AI Engineer');
  const [milestones, setMilestones] = useState(DEFAULT_MILESTONES['AI Engineer']);
  const [aiPlan, setAiPlan] = useState('');
  const [aiNotice, setAiNotice] = useState('');
  const [loading, setLoading] = useState(false);

  const handleRoleChange = (nextRole) => {
    setRole(nextRole);
    setMilestones(DEFAULT_MILESTONES[nextRole] || DEFAULT_MILESTONES['AI Engineer']);
    setAiPlan('');
    setAiNotice('');
  };

  const toggleDone = (id) => {
    setMilestones((prev) => prev.map((m) => (m.id === id ? { ...m, done: !m.done } : m)));
  };

  const generateAIRoadmap = async () => {
    setLoading(true);
    setAiNotice('');
    setAiPlan('');
    const resp = await invokeAI('roadmap', { targetRole: role, skills: ROLE_BENCHMARKS[role] || [] }, language);
    setLoading(false);
    if (resp.configured && resp.text) setAiPlan(resp.text);
    else setAiNotice(resp.message || 'AI key not configured.');
  };

  const completedCount = milestones.filter((m) => m.done).length;
  const pct = Math.round((completedCount / milestones.length) * 100);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Personalized AI Learning Roadmap"
        description="Structured Beginner → Intermediate → Advanced weekly milestones aligned to your career target."
        actions={
          <button type="button" onClick={generateAIRoadmap} disabled={loading} className="btn-orange !py-2.5 !px-5 text-xs">
            <Sparkles className="h-4 w-4" /> {loading ? 'Generating...' : 'Personalize With AI'}
          </button>
        }
      />

      <div className="dash-card flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-[240px]">
          <label className="dash-label">Target Role Track</label>
          <select value={role} onChange={(e) => handleRoleChange(e.target.value)} className="dash-input">
            {Object.keys(ROLE_BENCHMARKS).map((r) => <option key={r} value={r}>{r}</option>)}
          </select>
        </div>
        <div className="min-w-[240px] flex-1">
          <div className="flex justify-between text-xs font-bold">
            <span className="text-slate-600">Milestone Completion</span>
            <span className="text-[#2f9e73]">{completedCount}/{milestones.length} ({pct}%)</span>
          </div>
          <div className="mt-1.5 h-3 overflow-hidden rounded-full bg-slate-100">
            <div className="h-full rounded-full bg-[#3aa17e] transition-all" style={{ width: `${pct}%` }} />
          </div>
        </div>
      </div>

      {aiNotice && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs font-medium text-amber-900">
          <strong>AI Notice:</strong> {aiNotice}
        </div>
      )}
      {aiPlan && (
        <div className="rounded-2xl border border-indigo-200 bg-indigo-50/70 p-5 text-sm leading-relaxed text-slate-800 whitespace-pre-wrap">
          {aiPlan}
        </div>
      )}

      <div className="grid gap-5 md:grid-cols-3">
        {['beginner', 'intermediate', 'advanced'].map((lvl) => (
          <div key={lvl} className="dash-card space-y-3">
            <div className="flex items-center gap-2">
              <Map className="h-4 w-4 text-indigo-600" />
              <h2 className="text-sm font-extrabold uppercase tracking-wide text-slate-900">{lvl}</h2>
            </div>
            {milestones.filter((m) => m.level === lvl).map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => toggleDone(m.id)}
                className={`flex w-full items-start gap-3 rounded-2xl border p-3.5 text-left transition ${
                  m.done ? 'border-emerald-200 bg-emerald-50/60' : 'border-slate-200 hover:border-indigo-300'
                }`}
              >
                {m.done ? (
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#2f9e73]" />
                ) : (
                  <Circle className="mt-0.5 h-5 w-5 shrink-0 text-slate-300" />
                )}
                <div>
                  <Badge tone={lvl === 'beginner' ? 'sky' : lvl === 'intermediate' ? 'orange' : 'indigo'}>Week {m.week}</Badge>
                  <p className={`mt-1.5 text-sm font-bold ${m.done ? 'text-emerald-900 line-through' : 'text-slate-900'}`}>
                    {m.title}
                  </p>
                </div>
              </button>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
