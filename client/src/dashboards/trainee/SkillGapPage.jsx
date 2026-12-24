import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';
import { Plus, Sparkles, Target, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { supabase } from '../../services/supabaseClient';
import { invokeAI, ROLE_BENCHMARKS } from '../../services/aiService';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { useToast } from '../../context/ToastContext';
import { Badge, PageHeader } from '../../components/UIPrimitives';

export default function SkillGapPage() {
  const { user } = useAuth();
  const { language } = useLanguage();
  const toast = useToast();

  const [targetRole, setTargetRole] = useState('AI Engineer');
  const [mySkills, setMySkills] = useState([
    { skill_name: 'Python', category: 'technical', proficiency: 78 },
    { skill_name: 'SQL', category: 'technical', proficiency: 70 },
    { skill_name: 'Machine Learning', category: 'technical', proficiency: 62 },
    { skill_name: 'Communication', category: 'soft', proficiency: 80 },
    { skill_name: 'Problem Solving', category: 'soft', proficiency: 75 },
  ]);
  const [newSkill, setNewSkill] = useState('');
  const [newLevel, setNewLevel] = useState(60);
  const [courses, setCourses] = useState([]);
  const [aiAdvice, setAiAdvice] = useState('');
  const [aiStatus, setAiStatus] = useState('');
  const [analyzing, setAnalyzing] = useState(false);

  useEffect(() => {
    const load = async () => {
      if (!supabase) return;
      const [{ data: cData }, { data: sData }] = await Promise.all([
        supabase.from('courses').select('id, title, category, difficulty, duration').eq('status', 'published'),
        user?._id
          ? supabase.from('trainee_skills').select('skill_name, category, proficiency').eq('trainee_id', user._id)
          : Promise.resolve({ data: [] }),
      ]);
      setCourses(cData || []);
      if (sData && sData.length > 0) setMySkills(sData);
    };
    load();
  }, [user?._id]);

  const benchmark = ROLE_BENCHMARKS[targetRole] || ROLE_BENCHMARKS['AI Engineer'];
  const skillMap = Object.fromEntries(mySkills.map((s) => [s.skill_name.toLowerCase(), s.proficiency]));

  const radarData = benchmark.map((req) => ({
    skill: req,
    current: skillMap[req.toLowerCase()] || 0,
    required: 80,
  }));

  const missingSkills = benchmark.filter((req) => (skillMap[req.toLowerCase()] || 0) < 50);
  const matchedSkills = benchmark.filter((req) => (skillMap[req.toLowerCase()] || 0) >= 50);
  const avgFit = Math.round(
    radarData.reduce((acc, r) => acc + Math.min(r.current / r.required, 1) * 100, 0) /
      Math.max(radarData.length, 1)
  );

  const recommendedCourses = courses.filter((c) =>
    missingSkills.some(
      (ms) =>
        c.category.toLowerCase().includes(ms.toLowerCase()) ||
        c.title.toLowerCase().includes(ms.toLowerCase()) ||
        (ms === 'Deep Learning' && c.title.toLowerCase().includes('ai')) ||
        (ms === 'NLP' && c.title.toLowerCase().includes('nlp')) ||
        (ms === 'React' && c.title.toLowerCase().includes('mern')) ||
        (ms === 'Kubernetes' && c.title.toLowerCase().includes('kubernetes')) ||
        (ms === 'OWASP Security' && c.title.toLowerCase().includes('security'))
    )
  );

  const addSkill = async () => {
    const clean = newSkill.trim();
    if (!clean) return;
    const entry = { skill_name: clean, category: 'technical', proficiency: Number(newLevel) };
    setMySkills((prev) => [...prev.filter((x) => x.skill_name.toLowerCase() !== clean.toLowerCase()), entry]);
    setNewSkill('');
    if (supabase && user?._id) {
      await supabase.from('trainee_skills').upsert({ trainee_id: user._id, ...entry }).catch(() => {});
    }
    toast.success(`Added ${clean} (${newLevel}%).`);
  };

  const runAIAnalysis = async () => {
    setAnalyzing(true);
    setAiStatus('');
    setAiAdvice('');
    const resp = await invokeAI(
      'skill_gap',
      { targetRole, skills: mySkills, missingSkills },
      language
    );
    setAnalyzing(false);
    if (resp.configured && resp.text) {
      setAiAdvice(resp.text);
    } else {
      setAiStatus(resp.message || 'AI API key not configured.');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="AI Skill Gap Analyzer"
        description="Compare your current technical and soft skills against target role benchmarks from live Postgres data."
        actions={
          <button type="button" onClick={runAIAnalysis} disabled={analyzing} className="btn-orange !py-2.5 !px-5 text-xs">
            <Sparkles className="h-4 w-4" /> {analyzing ? 'Analyzing...' : 'Generate AI Gap Report'}
          </button>
        }
      />

      {/* Role + Add skill */}
      <div className="dash-card grid gap-4 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <label className="dash-label">Target Career Role</label>
          <select value={targetRole} onChange={(e) => setTargetRole(e.target.value)} className="dash-input">
            {Object.keys(ROLE_BENCHMARKS).map((r) => (
              <option key={r} value={r}>{r}</option>
            ))}
          </select>
        </div>
        <div className="lg:col-span-4">
          <label className="dash-label">Add / Update Skill</label>
          <input
            type="text"
            value={newSkill}
            onChange={(e) => setNewSkill(e.target.value)}
            placeholder="e.g. Deep Learning, Docker, NLP..."
            className="dash-input"
          />
        </div>
        <div className="lg:col-span-2">
          <label className="dash-label">Proficiency: {newLevel}%</label>
          <input
            type="range"
            min={10}
            max={100}
            value={newLevel}
            onChange={(e) => setNewLevel(Number(e.target.value))}
            className="mt-2.5 w-full accent-indigo-600"
          />
        </div>
        <div className="flex items-end lg:col-span-2">
          <button type="button" onClick={addSkill} className="btn-primary w-full">
            <Plus className="h-4 w-4" /> Save
          </button>
        </div>
      </div>

      {aiStatus && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs font-medium text-amber-900">
          <strong>Server-Side AI Configuration Notice:</strong> {aiStatus}
        </div>
      )}
      {aiAdvice && (
        <div className="rounded-2xl border border-indigo-200 bg-indigo-50/70 p-5 text-sm leading-relaxed text-slate-800 whitespace-pre-wrap">
          <p className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase text-indigo-700">
            <Sparkles className="h-4 w-4" /> AI-Generated Gap Analysis
          </p>
          {aiAdvice}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Radar chart */}
        <div className="dash-card lg:col-span-7">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
              <Target className="h-5 w-5 text-indigo-600" /> Skill Benchmark Radar — {targetRole}
            </h2>
            <Badge tone={avgFit >= 70 ? 'emerald' : 'orange'}>{avgFit}% Role Fit</Badge>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={radarData}>
                <PolarGrid />
                <PolarAngleAxis dataKey="skill" tick={{ fontSize: 11 }} />
                <PolarRadiusAxis domain={[0, 100]} tick={{ fontSize: 10 }} />
                <Radar name="Required" dataKey="required" stroke="#f58a1f" fill="#f58a1f" fillOpacity={0.14} />
                <Radar name="Your Level" dataKey="current" stroke="#3aa17e" fill="#3aa17e" fillOpacity={0.45} />
                <Tooltip />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Proficiency bars */}
        <div className="dash-card space-y-4 lg:col-span-5">
          <h2 className="text-base font-bold text-slate-900">Proficiency Breakdown</h2>
          <div className="space-y-3">
            {radarData.map((r) => (
              <div key={r.skill}>
                <div className="mb-1 flex justify-between text-xs font-semibold">
                  <span className="text-slate-700">{r.skill}</span>
                  <span className={r.current >= 50 ? 'text-emerald-700' : 'text-rose-600'}>{r.current}%</span>
                </div>
                <div className="h-2.5 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className={`h-full rounded-full ${r.current >= 50 ? 'bg-[#3aa17e]' : 'bg-rose-500'}`}
                    style={{ width: `${r.current}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-3 border-t border-slate-100 pt-3 text-xs">
            <div>
              <p className="mb-1.5 flex items-center gap-1 font-bold text-emerald-700"><CheckCircle2 className="h-3.5 w-3.5" /> On Track ({matchedSkills.length})</p>
              <div className="flex flex-wrap gap-1">{matchedSkills.map((s) => <Badge key={s} tone="emerald">{s}</Badge>)}</div>
            </div>
            <div>
              <p className="mb-1.5 flex items-center gap-1 font-bold text-rose-600"><AlertTriangle className="h-3.5 w-3.5" /> Gaps ({missingSkills.length})</p>
              <div className="flex flex-wrap gap-1">{missingSkills.length ? missingSkills.map((s) => <Badge key={s} tone="rose">{s}</Badge>) : <span className="text-emerald-600">None!</span>}</div>
            </div>
          </div>
        </div>
      </div>

      {/* Recommended Courses */}
      <div className="dash-card">
        <h2 className="mb-3 text-base font-bold text-slate-900">Recommended Training Programs</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {(recommendedCourses.length > 0 ? recommendedCourses : courses.slice(0, 3)).map((c) => (
            <Link key={c.id} to={`/trainee/courses/${c.id}`} className="rounded-2xl border border-slate-200 p-4 transition hover:border-indigo-300 hover:bg-indigo-50/30">
              <Badge tone="indigo">{c.category}</Badge>
              <h3 className="mt-2 text-sm font-bold text-slate-900">{c.title}</h3>
              <p className="mt-1 text-xs text-slate-500">{c.difficulty} • {c.duration}</p>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
