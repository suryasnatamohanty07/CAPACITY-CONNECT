import React, { useEffect, useState } from 'react';
import { ArrowRight, Bookmark, CheckCircle2, Compass, Info, Layers, Target } from 'lucide-react';
import { supabase } from '../../services/supabaseClient';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { Badge, LoadingState, PageHeader } from '../../components/UIPrimitives';

const TIMELINE_STAGES = [
  { key: 'current', label: 'Current Skills' },
  { key: 'gaps', label: 'Skill Gaps' },
  { key: 'learn', label: 'Learning Plan' },
  { key: 'projects', label: 'Projects' },
  { key: 'assess', label: 'Assessments' },
  { key: 'role', label: 'Target Role' },
];

export default function CareerPathExplorerPage() {
  const { user } = useAuth();
  const toast = useToast();
  const [templates, setTemplates] = useState([]);
  const [verifiedSkills, setVerifiedSkills] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [compareIds, setCompareIds] = useState([]);
  const [level, setLevel] = useState('Beginner');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const [{ data: cp }, { data: sv }] = await Promise.all([
          supabase.from('career_paths').select('*').eq('is_template', true).order('target_role'),
          supabase.from('skill_verifications').select('skill_name, status'),
        ]);
        setTemplates(cp || []);
        setSelectedId((cp || [])[0]?.id || null);
        setCompareIds((cp || []).slice(0, 2).map((x) => x.id));
        setVerifiedSkills((sv || []).filter((s) => s.status !== 'rejected').map((s) => s.skill_name.toLowerCase()));
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const toggleCompare = (id) => {
    setCompareIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : prev.length < 3 ? [...prev, id] : [...prev.slice(1), id],
    );
  };

  const savePath = async (tpl) => {
    const { data: sess } = await supabase.auth.getSession();
    if (!sess?.session) return toast.info('Sign in with a verified Supabase Auth account to save custom career paths to your profile.');
    const { error } = await supabase.from('career_paths').insert({
      owner_id: user?._id || user?.id,
      is_template: false,
      target_role: tpl.target_role,
      current_level: level,
      career_interests: tpl.career_interests,
      required_technical_skills: tpl.required_technical_skills,
      required_soft_skills: tpl.required_soft_skills,
      recommended_courses: tpl.recommended_courses,
      suggested_projects: tpl.suggested_projects,
      recommended_certifications: tpl.recommended_certifications,
      estimated_effort_hours: tpl.estimated_effort_hours,
      estimated_months: tpl.estimated_months,
      summary: tpl.summary,
      is_saved: true,
    });
    if (error) return toast.error(error.message);
    toast.success(`Saved "${tpl.target_role}" to your career paths!`);
  };

  const active = templates.find((t) => t.id === selectedId);
  const activeMatching = (active?.required_technical_skills || []).filter((s) => verifiedSkills.includes(s.toLowerCase()));
  const activeMissing = (active?.required_technical_skills || []).filter((s) => !verifiedSkills.includes(s.toLowerCase()));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Career Path Explorer"
        subtitle="Simulate progression across 10 target roles, inspect skill gaps against live records, and compare paths side-by-side."
      />

      <div className="flex items-start gap-2 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
        <Info className="mt-0.5 h-4 w-4 shrink-0" />
        <span><strong>Guidance Disclaimer:</strong> Career path recommendations and estimated learning hours are structured planning guidance only and do not guarantee employment outcomes.</span>
      </div>

      {loading ? <LoadingState /> : (
        <>
          <div className="dash-card space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-bold uppercase tracking-wide text-slate-600">Select Target Role ({templates.length})</h2>
              <select value={level} onChange={(e) => setLevel(e.target.value)} className="dash-input w-auto text-xs">
                <option>Beginner</option>
                <option>Intermediate</option>
                <option>Advanced</option>
              </select>
            </div>
            <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
              {templates.map((t) => {
                const isSel = t.id === selectedId;
                const isCmp = compareIds.includes(t.id);
                return (
                  <div key={t.id} className={`rounded-xl border p-3 transition ${isSel ? 'border-indigo-600 bg-indigo-50/70' : 'border-slate-200 bg-white hover:bg-slate-50'}`}>
                    <button type="button" onClick={() => setSelectedId(t.id)} className="w-full text-left">
                      <p className="text-sm font-bold text-slate-900">{t.target_role}</p>
                      <p className="mt-0.5 text-[11px] text-slate-500">~{t.estimated_effort_hours} hrs • {t.estimated_months} mo</p>
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleCompare(t.id)}
                      className={`mt-2 rounded-full px-2 py-0.5 text-[10px] font-bold ${isCmp ? 'bg-teal-600 text-white' : 'bg-slate-100 text-slate-600'}`}
                    >
                      {isCmp ? 'Comparing ✓' : '+ Compare'}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {active && (
            <div className="dash-card space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <Compass className="h-5 w-5 text-indigo-600" />
                    <h2 className="text-xl font-extrabold text-slate-900">{active.target_role}</h2>
                    <Badge tone="indigo">{active.estimated_months} months est.</Badge>
                  </div>
                  <p className="mt-1 text-sm text-slate-600">{active.summary}</p>
                </div>
                <button type="button" onClick={() => savePath(active)} className="btn-primary">
                  <Bookmark className="h-4 w-4" /> Save Career Path
                </button>
              </div>

              {/* Interactive Timeline */}
              <div className="overflow-x-auto pb-2">
                <div className="flex min-w-[680px] items-center gap-2">
                  {TIMELINE_STAGES.map((st, idx) => (
                    <React.Fragment key={st.key}>
                      <div className="flex-1 rounded-xl border border-slate-200 bg-slate-50 p-3 text-center">
                        <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-indigo-600 text-xs font-bold text-white">{idx + 1}</span>
                        <p className="mt-1.5 text-xs font-bold text-slate-900">{st.label}</p>
                        <p className="mt-0.5 text-[10px] text-slate-500">
                          {st.key === 'current' && `${activeMatching.length} matched`}
                          {st.key === 'gaps' && `${activeMissing.length} missing`}
                          {st.key === 'learn' && `${(active.recommended_courses || []).length} courses`}
                          {st.key === 'projects' && `${(active.suggested_projects || []).length} projects`}
                          {st.key === 'assess' && 'Skill verification'}
                          {st.key === 'role' && active.target_role}
                        </p>
                      </div>
                      {idx < TIMELINE_STAGES.length - 1 && <ArrowRight className="h-4 w-4 shrink-0 text-slate-400" />}
                    </React.Fragment>
                  ))}
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-3">
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-4">
                  <p className="text-xs font-bold uppercase text-emerald-800"><CheckCircle2 className="mr-1 inline h-3.5 w-3.5" /> Matching Skills ({activeMatching.length})</p>
                  <div className="mt-2 flex flex-wrap gap-1.5">{activeMatching.map((s) => <Badge key={s} tone="emerald">{s}</Badge>)}</div>
                  {activeMatching.length === 0 && <p className="mt-2 text-xs text-slate-500">Verify foundational skills to track matches.</p>}
                </div>
                <div className="rounded-xl border border-rose-200 bg-rose-50/40 p-4">
                  <p className="text-xs font-bold uppercase text-rose-800"><Target className="mr-1 inline h-3.5 w-3.5" /> Missing Competencies ({activeMissing.length})</p>
                  <div className="mt-2 flex flex-wrap gap-1.5">{activeMissing.map((s) => <Badge key={s} tone="rose">{s}</Badge>)}</div>
                </div>
                <div className="rounded-xl border border-indigo-200 bg-indigo-50/40 p-4">
                  <p className="text-xs font-bold uppercase text-indigo-800"><Layers className="mr-1 inline h-3.5 w-3.5" /> Courses & Projects</p>
                  <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-slate-700">
                    {(active.recommended_courses || []).map((c) => <li key={c}>{c}</li>)}
                    {(active.suggested_projects || []).map((p) => <li key={p} className="text-teal-800">Project: {p}</li>)}
                  </ul>
                </div>
              </div>
            </div>
          )}

          {compareIds.length >= 2 && (
            <div className="dash-card">
              <h3 className="mb-3 text-base font-bold text-slate-900">Side-by-Side Path Comparison</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-100 text-[11px] uppercase text-slate-500">
                      <th className="py-2 pr-3">Role</th>
                      <th className="py-2 pr-3">Tech Skills</th>
                      <th className="py-2 pr-3">Soft Skills</th>
                      <th className="py-2 pr-3">Est. Effort</th>
                      <th className="py-2">Certification</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {templates.filter((t) => compareIds.includes(t.id)).map((t) => (
                      <tr key={t.id}>
                        <td className="py-2.5 pr-3 font-bold text-slate-900">{t.target_role}</td>
                        <td className="py-2.5 pr-3 text-slate-600">{(t.required_technical_skills || []).join(', ')}</td>
                        <td className="py-2.5 pr-3 text-slate-600">{(t.required_soft_skills || []).join(', ')}</td>
                        <td className="py-2.5 pr-3 font-semibold text-indigo-700">{t.estimated_effort_hours} hrs / {t.estimated_months} mo</td>
                        <td className="py-2.5 text-slate-600">{(t.recommended_certifications || []).join(', ')}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
