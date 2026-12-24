import React from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Info, ShieldCheck, TrendingUp } from 'lucide-react';
import { Badge, PageHeader } from '../../components/UIPrimitives';

const CATEGORIES = [
  { name: 'Technical Skills', weight: 25, score: 78 },
  { name: 'Soft Skills', weight: 15, score: 82 },
  { name: 'Course Completion', weight: 20, score: 83 },
  { name: 'Assessments', weight: 20, score: 95 },
  { name: 'Practical Projects', weight: 10, score: 80 },
  { name: 'Attendance', weight: 10, score: 88 },
];

export default function CareerReadinessPage() {
  const overall = Math.round(CATEGORIES.reduce((s, c) => s + (c.score * c.weight) / 100, 0));

  return (
    <div className="space-y-6">
      <PageHeader
        title="AI Career Readiness Score"
        description="Transparent multi-factor readiness indicator derived from your learning progress and evaluations."
      />

      <div className="bg-chalk-grid flex flex-col items-center justify-between gap-6 rounded-3xl p-8 text-white shadow-card sm:flex-row">
        <div>
          <Badge tone="emerald">Weighted Readiness Formula</Badge>
          <h2 className="font-display-bold mt-2 text-3xl uppercase text-[#fff1ce]">Overall Readiness</h2>
          <p className="mt-2 max-w-xl text-sm text-slate-300">
            Computed transparently from 6 measurable categories below: Technical Skills (25%), Soft Skills (15%), Course Completion (20%), Assessments (20%), Practical Projects (10%), and Training Attendance (10%).
          </p>
        </div>
        <div className="flex h-36 w-36 shrink-0 flex-col items-center justify-center rounded-full border-4 border-[#3aa17e] bg-white/10 text-center">
          <span className="font-display-bold text-4xl text-[#f9b932]">{overall}</span>
          <span className="text-xs font-bold uppercase text-slate-200">out of 100</span>
        </div>
      </div>

      <div className="flex items-start gap-2.5 rounded-2xl border border-sky-200 bg-sky-50 px-4 py-3 text-xs font-medium text-sky-900">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-sky-600" />
        <span>
          <strong>Transparency Note:</strong> This score measures training progress against skill benchmarks to guide upskilling priorities. It is <strong>not</strong> a guaranteed prediction of employment or hiring outcomes.
        </span>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="dash-card lg:col-span-7">
          <h3 className="mb-4 text-base font-bold text-slate-900">Category Scores</h3>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={CATEGORIES} layout="vertical" margin={{ left: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis type="number" domain={[0, 100]} unit="%" tick={{ fontSize: 11 }} />
                <YAxis type="category" dataKey="name" width={120} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="score" fill="#4f46e5" radius={[0, 8, 8, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="dash-card space-y-4 lg:col-span-5">
          <div>
            <h3 className="flex items-center gap-2 text-sm font-bold text-emerald-700"><ShieldCheck className="h-4 w-4" /> Top Strengths</h3>
            <ul className="mt-2 space-y-1.5 text-sm text-slate-700">
              <li>• Assessment mastery (95% average score)</li>
              <li>• Strong session attendance (88%)</li>
              <li>• Consistent course completion pace</li>
            </ul>
          </div>
          <div className="border-t border-slate-100 pt-4">
            <h3 className="flex items-center gap-2 text-sm font-bold text-amber-700"><TrendingUp className="h-4 w-4" /> Recommended Next Steps</h3>
            <ul className="mt-2 space-y-1.5 text-sm text-slate-700">
              <li>• Add 1 more deployed project to Skill Portfolio (+10% weight)</li>
              <li>• Complete missing benchmark skills in Skill Gap Analyzer</li>
              <li>• Practice 2 rounds in the AI Mock Interview Simulator</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
