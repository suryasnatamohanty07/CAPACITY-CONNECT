import React, { useState } from 'react';
import { Sparkles, Wand2 } from 'lucide-react';
import { invokeAI } from '../../services/aiService';
import { useLanguage } from '../../context/LanguageContext';
import { Badge, PageHeader } from '../../components/UIPrimitives';

export default function TrainerAIGeneratorPage({ mode = 'course' }) {
  const { language } = useLanguage();
  const isQuiz = mode === 'quiz';

  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState('Artificial Intelligence');
  const [difficulty, setDifficulty] = useState('Intermediate');
  const [context, setContext] = useState('');
  const [count, setCount] = useState(5);
  const [generating, setGenerating] = useState(false);
  const [output, setOutput] = useState('');
  const [notice, setNotice] = useState('');

  const handleGenerate = async (e) => {
    e.preventDefault();
    setGenerating(true);
    setOutput('');
    setNotice('');

    const resp = await invokeAI(
      isQuiz ? 'quiz_gen' : 'course_gen',
      isQuiz
        ? { topic: title || subject, difficulty, count, context }
        : { title, subject, difficulty, context },
      language
    );

    setGenerating(false);
    if (resp.configured && resp.text) {
      setOutput(resp.text);
    } else {
      setNotice(resp.message || 'AI API key not configured in Supabase Edge Function Secrets.');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={isQuiz ? 'AI Quiz Generator' : 'AI Course Generator'}
        description={
          isQuiz
            ? 'Generate editable MCQs, True/False, and short-answer quizzes directly from lesson content.'
            : 'Draft structured course outlines, learning objectives, chapter summaries, and sample MCQs via server-side LLM.'
        }
        actions={<Badge tone="indigo">Language: {language.toUpperCase()}</Badge>}
      />

      <form onSubmit={handleGenerate} className="dash-card space-y-4">
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <label className="dash-label">{isQuiz ? 'Quiz Topic' : 'Course Title'}</label>
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={isQuiz ? 'e.g. Kubernetes Services & Ingress' : 'e.g. Applied Generative AI for Teams'}
              className="dash-input"
            />
          </div>
          <div>
            <label className="dash-label">Difficulty</label>
            <select value={difficulty} onChange={(e) => setDifficulty(e.target.value)} className="dash-input">
              <option>Beginner</option>
              <option>Intermediate</option>
              <option>Advanced</option>
            </select>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="dash-label">Subject Area</label>
            <input value={subject} onChange={(e) => setSubject(e.target.value)} className="dash-input" />
          </div>
          {isQuiz && (
            <div>
              <label className="dash-label">Number of Questions</label>
              <input type="number" min={3} max={15} value={count} onChange={(e) => setCount(Number(e.target.value))} className="dash-input" />
            </div>
          )}
        </div>

        <div>
          <label className="dash-label">Reference Notes / Outline Context (optional)</label>
          <textarea
            rows={4}
            value={context}
            onChange={(e) => setContext(e.target.value)}
            placeholder="Paste syllabus notes, chapter text, or objectives to ground the AI draft..."
            className="dash-input"
          />
        </div>

        <button type="submit" disabled={generating} className="btn-orange">
          <Wand2 className="h-4 w-4" /> {generating ? 'Generating via Edge Function...' : isQuiz ? 'Generate Quiz Draft' : 'Generate Course Outline'}
        </button>
      </form>

      {notice && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs font-medium text-amber-900">
          <strong>Configuration Required:</strong> {notice}
        </div>
      )}

      {output && (
        <div className="dash-card space-y-2">
          <h3 className="flex items-center gap-2 text-sm font-bold uppercase text-indigo-700">
            <Sparkles className="h-4 w-4" /> Editable AI Draft
          </h3>
          <textarea rows={14} value={output} onChange={(e) => setOutput(e.target.value)} className="dash-input font-mono text-xs" />
        </div>
      )}
    </div>
  );
}
