import React, { useEffect, useState } from 'react';
import * as XLSX from 'xlsx';
import { Download, Search, Sparkles } from 'lucide-react';
import { supabase } from '../../services/supabaseClient';
import { invokeAI } from '../../services/aiService';
import { useLanguage } from '../../context/LanguageContext';
import { useToast } from '../../context/ToastContext';
import { Badge, LoadingState, Modal, PageHeader } from '../../components/UIPrimitives';

const SKILLS_ORDER = [
  'Programming',
  'Data Science',
  'Artificial Intelligence',
  'Machine Learning',
  'Cloud Computing',
  'Cybersecurity',
  'Communication',
  'Leadership',
  'Problem Solving',
  'Project Management',
];

const cellColor = (val) => {
  if (val === null || val === undefined) return 'bg-slate-200 text-slate-600';
  if (val >= 75) return 'bg-emerald-500 text-white hover:bg-emerald-600';
  if (val >= 60) return 'bg-amber-300 text-slate-900 hover:bg-amber-400';
  if (val >= 45) return 'bg-orange-400 text-white hover:bg-orange-500';
  return 'bg-rose-500 text-white hover:bg-rose-600';
};

const statusLabel = (val) => {
  if (val === null || val === undefined) return 'No Data';
  if (val >= 75) return 'Strong';
  if (val >= 60) return 'Moderate';
  if (val >= 45) return 'Needs Improvement';
  return 'Critical Gap';
};

export default function AdminSkillsHeatmapPage() {
  const { language } = useLanguage();
  const toast = useToast();
  const [depts, setDepts] = useState([]);
  const [skills, setSkills] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deptFilter, setDeptFilter] = useState('All');
  const [catFilter, setCatFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [selectedCell, setSelectedCell] = useState(null);
  const [aiSummary, setAiSummary] = useState('');
  const [aiNotice, setAiNotice] = useState('');
  const [summarizing, setSummarizing] = useState(false);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const [{ data: d }, { data: s }] = await Promise.all([
          supabase.from('organizational_departments').select('*').order('name'),
          supabase.from('department_skills').select('*'),
        ]);
        setDepts(d || []);
        setSkills(s || []);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const visibleDepts = depts.filter((d) =>
    (deptFilter === 'All' || d.name === deptFilter) &&
    (!search || d.name.toLowerCase().includes(search.toLowerCase()))
  );

  const visibleSkills = SKILLS_ORDER.filter((sk) => {
    const sample = skills.find((s) => s.skill_name === sk);
    if (catFilter !== 'All' && sample?.skill_category !== catFilter) return false;
    return !search || sk.toLowerCase().includes(search.toLowerCase()) || visibleDepts.length > 0;
  });

  const exportCsv = () => {
    const rows = skills.map((s) => ({
      Department: depts.find((d) => d.id === s.department_id)?.name || '',
      Skill: s.skill_name,
      Category: s.skill_category,
      Current: s.current_proficiency ?? 'N/A',
      Required: s.required_proficiency,
      Status: statusLabel(s.current_proficiency),
    }));
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'SkillsHeatmap');
    XLSX.writeFile(wb, 'organizational-skills-heatmap.xlsx');
    toast.success('Exported Skills Heatmap Excel report!');
  };

  const generateSummary = async () => {
    setSummarizing(true);
    setAiSummary('');
    setAiNotice('');
    const critical = skills
      .filter((s) => s.current_proficiency !== null && s.current_proficiency < 45)
      .map((s) => `${depts.find((d) => d.id === s.department_id)?.name}: ${s.skill_name} (${s.current_proficiency}%)`);
    const resp = await invokeAI(
      'chat',
      { message: `Summarize these critical organizational skill gaps and recommend immediate training priorities: ${critical.join(', ')}` },
      language
    );
    setSummarizing(false);
    if (resp.configured && resp.text) setAiSummary(resp.text);
    else setAiNotice(resp.message || `Deterministic highlight: ${critical.length} critical gaps found — top priorities: ${critical.slice(0, 4).join('; ')}.`);
  };

  if (loading) return <LoadingState label="Building organizational skills heatmap..." />;

  const criticalCount = skills.filter((s) => s.current_proficiency !== null && s.current_proficiency < 45).length;
  const noDataCount = skills.filter((s) => s.current_proficiency === null).length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Organizational Skills Intelligence"
        description="Interactive color-coded heatmap of technical & soft skill proficiency across departments (live Supabase Postgres)."
        actions={
          <>
            <button type="button" onClick={generateSummary} disabled={summarizing} className="btn-orange !py-2 !px-4 text-xs">
              <Sparkles className="h-3.5 w-3.5" /> {summarizing ? 'Analyzing...' : 'AI Gap Summary'}
            </button>
            <button type="button" onClick={exportCsv} className="btn-emerald !py-2 !px-4 text-xs">
              <Download className="h-3.5 w-3.5" /> Export Excel
            </button>
          </>
        }
      />

      {/* Legend & Quick Stats */}
      <div className="dash-card flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3 text-xs font-bold">
          <span className="inline-flex items-center gap-1.5"><span className="h-3.5 w-3.5 rounded bg-emerald-500" /> Strong (75%+)</span>
          <span className="inline-flex items-center gap-1.5"><span className="h-3.5 w-3.5 rounded bg-amber-300" /> Moderate (60–74%)</span>
          <span className="inline-flex items-center gap-1.5"><span className="h-3.5 w-3.5 rounded bg-orange-400" /> Improve (45–59%)</span>
          <span className="inline-flex items-center gap-1.5"><span className="h-3.5 w-3.5 rounded bg-rose-500" /> Critical Gap (&lt;45%)</span>
          <span className="inline-flex items-center gap-1.5"><span className="h-3.5 w-3.5 rounded bg-slate-200" /> No Data</span>
        </div>
        <div className="flex gap-2">
          <Badge tone="rose">{criticalCount} Critical Gaps</Badge>
          <Badge tone="slate">{noDataCount} Pending Assessments</Badge>
        </div>
      </div>

      {/* Filters */}
      <div className="dash-card grid gap-3 sm:grid-cols-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search department or skill..." className="dash-input pl-9" />
        </div>
        <select value={deptFilter} onChange={(e) => setDeptFilter(e.target.value)} className="dash-input">
          <option value="All">All Departments</option>
          {depts.map((d) => <option key={d.id} value={d.name}>{d.name}</option>)}
        </select>
        <select value={catFilter} onChange={(e) => setCatFilter(e.target.value)} className="dash-input">
          <option value="All">All Skill Categories</option>
          <option value="technical">Technical Skills</option>
          <option value="soft">Soft Skills</option>
        </select>
      </div>

      {aiNotice && <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs font-medium text-amber-900">{aiNotice}</div>}
      {aiSummary && <div className="rounded-2xl border border-indigo-200 bg-indigo-50 p-4 text-sm whitespace-pre-wrap text-slate-800">{aiSummary}</div>}

      {/* Heatmap Matrix */}
      <div className="dash-card overflow-x-auto">
        <table className="w-full min-w-[920px] border-separate border-spacing-1.5 text-center text-xs">
          <thead>
            <tr>
              <th className="p-2 text-left font-extrabold uppercase text-slate-600">Department</th>
              {visibleSkills.map((sk) => (
                <th key={sk} className="p-1.5 font-bold text-slate-700 leading-tight">{sk}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {visibleDepts.map((dept) => (
              <tr key={dept.id}>
                <td className="p-2 text-left">
                  <p className="font-bold text-slate-900">{dept.name}</p>
                  <p className="text-[11px] text-slate-500">{dept.member_count} staff</p>
                </td>
                {visibleSkills.map((sk) => {
                  const rec = skills.find((s) => s.department_id === dept.id && s.skill_name === sk);
                  const val = rec ? rec.current_proficiency : null;
                  return (
                    <td key={sk}>
                      <button
                        type="button"
                        onClick={() => setSelectedCell({ dept, rec, skillName: sk })}
                        className={`w-full rounded-xl py-3 px-2 font-extrabold transition hover:scale-105 ${cellColor(val)}`}
                      >
                        {val !== null && val !== undefined ? `${val}%` : '—'}
                      </button>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Cell Drilldown Modal */}
      <Modal open={Boolean(selectedCell)} onClose={() => setSelectedCell(null)} title={selectedCell ? `${selectedCell.dept.name} — ${selectedCell.skillName}` : ''}>
        {selectedCell && (
          <div className="space-y-4 text-sm">
            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="rounded-xl bg-slate-50 p-3"><p className="text-xs text-slate-500">Current</p><p className="text-xl font-extrabold">{selectedCell.rec?.current_proficiency ?? 'N/A'}%</p></div>
              <div className="rounded-xl bg-indigo-50 p-3"><p className="text-xs text-indigo-600">Required</p><p className="text-xl font-extrabold text-indigo-700">{selectedCell.rec?.required_proficiency ?? 75}%</p></div>
              <div className="rounded-xl bg-amber-50 p-3"><p className="text-xs text-amber-700">Assessed</p><p className="text-xl font-extrabold text-amber-800">{selectedCell.rec?.assessed_count ?? 0}</p></div>
            </div>
            <p><strong>Department Lead:</strong> {selectedCell.dept.head_name} ({selectedCell.dept.member_count} members)</p>
            <p><strong>Status:</strong> <Badge tone={selectedCell.rec?.current_proficiency >= 75 ? 'emerald' : selectedCell.rec?.current_proficiency === null ? 'slate' : selectedCell.rec?.current_proficiency < 45 ? 'rose' : 'orange'}>{statusLabel(selectedCell.rec?.current_proficiency)}</Badge></p>
            <p className="rounded-xl bg-slate-50 p-3 text-slate-700">
              {selectedCell.rec?.current_proficiency === null
                ? `No assessment data recorded yet for ${selectedCell.skillName}. Schedule a diagnostic baseline assessment for ${selectedCell.dept.name}.`
                : selectedCell.rec.current_proficiency < selectedCell.rec.required_proficiency
                  ? `Priority training gap of ${selectedCell.rec.required_proficiency - selectedCell.rec.current_proficiency} points. Recommend assigning matching courses via Training Marketplace or Smart Trainer Matching.`
                  : `Proficiency meets or exceeds target benchmark. Maintain mastery through peer mentoring and quarterly challenges.`}
            </p>
          </div>
        )}
      </Modal>
    </div>
  );
}
