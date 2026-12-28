import React, { useState } from 'react';
import { CheckCircle2, Download, FileText, Lock, ShieldCheck, Sparkles, Upload } from 'lucide-react';
import { supabase } from '../../services/supabaseClient';
import { invokeAgents } from '../../services/aiService';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { Badge, PageHeader } from '../../components/UIPrimitives';

const MAX_RESUME_BYTES = 5 * 1024 * 1024;
const ALLOWED_EXTS = ['.pdf', '.docx', '.txt'];

const SAMPLE_RESUME_TEXT = `AARAV MEHTA
Email: aarav.mehta@learner.io | Phone: +91 98765 43210
Target Role: AI Engineer
GitHub: https://github.com/aarav-mehta-demo | LinkedIn: https://linkedin.com/in/aarav-mehta-demo

SUMMARY
B.Tech Computer Science graduate and trainee focused on building reliable AI applications, REST APIs, and analytics dashboards.

EDUCATION
B.Tech in Computer Science and Engineering (2022 - 2026)
National Institute of Technology, Rourkela | CGPA: 8.6 / 10

WORK EXPERIENCE
AI & Full-Stack Engineering Intern (May 2025 - Aug 2025) - CivicTech Analytics Lab
- Built an NLP document classification pipeline using Python and Scikit-learn, improving triage speed by 35%.
- Developed React and Tailwind CSS dashboards connected to PostgreSQL and Supabase APIs.
- Collaborated in an agile team of 4 engineers to write REST APIs and technical documentation.

TECHNICAL SKILLS
Python, Machine Learning, Deep Learning, NLP, SQL, PostgreSQL, JavaScript, React, Node.js, REST API, Docker, Git, AWS, Statistics

SOFT SKILLS
Communication, Problem Solving, Team Collaboration, Leadership

PROJECTS
- AI-Based Healthcare Triage Assistant (Python, Scikit-learn, React, Docker, Supabase)
- Executive Analytics Dashboard (React, Vite, Tailwind CSS, SQL, Node.js)

CERTIFICATIONS
- AWS Certified Cloud Practitioner (2025)
- Capacity Connect Applied Artificial Intelligence Foundations (2026)`;

export default function ProfileIntelligencePage() {
  const { user } = useAuth();
  const toast = useToast();
  const [file, setFile] = useState(null);
  const [resumeText, setResumeText] = useState('');
  const [targetRole, setTargetRole] = useState('AI Engineer');
  const [analyzing, setAnalyzing] = useState(false);
  const [analysis, setAnalysis] = useState(null);

  const handleFile = async (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const lower = f.name.toLowerCase();
    const validExt = ALLOWED_EXTS.some((ext) => lower.endsWith(ext));
    if (!validExt) {
      e.target.value = '';
      return toast.error('Privacy Guard: Only PDF, DOCX, or TXT files are allowed.');
    }
    if (f.size > MAX_RESUME_BYTES) {
      e.target.value = '';
      return toast.error('Privacy Guard: File exceeds the 5 MB private bucket limit.');
    }
    setFile(f);
    if (f.type === 'text/plain' || lower.endsWith('.txt')) {
      const txt = await f.text();
      setResumeText(txt);
      toast.success(`Loaded ${f.name} (${Math.max(1, Math.round(f.size / 1024))} KB) securely.`);
    } else {
      toast.info(`Selected ${f.name}. For PDF/DOCX binary parsing without external OCR keys, paste key resume text below or upload to secure private storage.`);
    }
  };

  const loadSampleResume = () => {
    const sampleFile = new File([SAMPLE_RESUME_TEXT], 'sample-resume-aarav-mehta.txt', { type: 'text/plain' });
    setFile(sampleFile);
    setResumeText(SAMPLE_RESUME_TEXT);
    toast.success('Sample resume loaded — click Analyze Resume Strictly!');
  };

  const downloadSampleResume = () => {
    const blob = new Blob([SAMPLE_RESUME_TEXT], { type: 'text/plain' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'sample-resume-aarav-mehta.txt';
    a.click();
    toast.success('Downloaded sample-resume-aarav-mehta.txt!');
  };

  const runAnalysis = async () => {
    if (!resumeText.trim()) return toast.warning('Paste resume text or select a .txt resume to analyze.');
    setAnalyzing(true);
    try {
      let storagePath = null;
      const { data: sess } = await supabase.auth.getSession();
      if (file && sess?.session) {
        storagePath = `${sess.session.user.id}/${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
        await supabase.storage.from('resumes-private').upload(storagePath, file, { upsert: true });
      }
      const res = await invokeAgents('resume_analyze', '', { text: resumeText, targetRole });
      if (!res?.success) return toast.error(res?.message || 'Resume analysis failed.');
      setAnalysis(res);

      if (sess?.session) {
        await supabase.from('resume_analyses').insert({
          user_id: user?._id || user?.id,
          file_name: file?.name || 'pasted-resume.txt',
          storage_path: storagePath,
          file_type: file?.type || 'text/plain',
          extracted_text: resumeText.slice(0, 8000),
          completeness_score: res.completenessScore,
          extracted_skills: res.extractedSkills || [],
          extracted_qualifications: res.extractedQualifications || [],
          extracted_certifications: res.extractedCertifications || [],
          missing_fields: res.missingFields || [],
          suggestions: res.suggestions || [],
          target_role: targetRole,
        });
      }
      toast.success('Resume analyzed! Review extracted items before approving profile updates.');
    } finally {
      setAnalyzing(false);
    }
  };

  const exportResume = () => {
    if (!analysis) return;
    const html = `<html><head><title>Improved Resume Summary</title></head><body style="font-family:sans-serif;padding:24px;max-width:720px;margin:auto"><h1>${user?.fullName || 'Learner'}</h1><p><strong>Target Role:</strong> ${targetRole}</p><h2>Verified / Extracted Skills</h2><p>${(analysis.extractedSkills || []).join(', ') || 'None extracted'}</p><h2>Qualifications</h2><p>${(analysis.extractedQualifications || []).join(', ') || 'Add real qualification'}</p><h2>Certifications</h2><p>${(analysis.extractedCertifications || []).join(', ') || 'None listed'}</p><h2>Suggested Improvements</h2><ul>${(analysis.suggestions || []).map((s) => `<li>${s}</li>`).join('')}</ul><p style="font-size:11px;color:#666">Generated strictly from user-provided text — no qualifications fabricated.</p></body></html>`;
    const blob = new Blob([html], { type: 'text/html' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `capacity-connect-resume-summary.html`;
    a.click();
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="AI Profile Intelligence"
        subtitle="Upload resumes into private owner-only storage (`resumes-private`), extract skills and completeness insights, and approve updates without fabricating credentials."
      />

      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-900">
        <div className="flex items-center gap-2">
          <Lock className="h-4 w-4 shrink-0" />
          <span><strong>Privacy Guard Active:</strong> Stored privately in <code>resumes-private</code> (5 MB max • PDF, DOCX, TXT • strict owner-only Storage RLS &amp; <code>resume_analyses</code> RLS).</span>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-2.5 py-0.5 text-[10px] font-bold uppercase text-white">
          <ShieldCheck className="h-3 w-3" /> Enforced
        </span>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <div className="dash-card space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-bold text-slate-900">Upload or Paste Resume</h2>
            <div className="flex items-center gap-1.5">
              <button type="button" onClick={loadSampleResume} className="rounded-lg bg-indigo-50 px-2.5 py-1 text-[11px] font-bold text-indigo-700 hover:bg-indigo-100">
                Use Sample
              </button>
              <button type="button" onClick={downloadSampleResume} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-600 hover:bg-slate-50">
                <Download className="h-3 w-3" /> .txt Sample
              </button>
            </div>
          </div>
          <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 p-6 text-center hover:border-indigo-400">
            <Upload className="h-6 w-6 text-indigo-600" />
            <p className="mt-2 text-sm font-semibold text-slate-700">{file ? file.name : 'Choose PDF, DOCX, or TXT file'}</p>
            <p className="text-xs text-slate-400">Stored privately when signed in</p>
            <input type="file" accept=".pdf,.docx,.txt" onChange={handleFile} className="hidden" />
          </label>

          <div>
            <label className="dash-label">Target Role</label>
            <select value={targetRole} onChange={(e) => setTargetRole(e.target.value)} className="dash-input">
              <option>AI Engineer</option>
              <option>Data Scientist</option>
              <option>Software Developer</option>
              <option>Cloud Engineer</option>
              <option>Cybersecurity Analyst</option>
            </select>
          </div>

          <div>
            <label className="dash-label">Resume Text (editable before analysis)</label>
            <textarea
              rows={7}
              value={resumeText}
              onChange={(e) => setResumeText(e.target.value)}
              placeholder="Paste your resume text here (e.g., B.Tech CS, Intern at..., built React & Python ML project, AWS Certified...)"
              className="dash-input"
            />
          </div>

          <button type="button" onClick={runAnalysis} disabled={analyzing} className="btn-primary w-full">
            <Sparkles className="h-4 w-4" /> {analyzing ? 'Analyzing Resume...' : 'Analyze Resume Strictly'}
          </button>
        </div>

        <div className="dash-card space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">Extraction Report</h2>
            {analysis && (
              <button type="button" onClick={exportResume} className="btn-secondary py-1.5 text-xs">
                <Download className="h-3.5 w-3.5" /> Export Summary
              </button>
            )}
          </div>

          {!analysis ? (
            <div className="flex flex-col items-center justify-center py-16 text-center text-slate-400">
              <FileText className="h-10 w-10" />
              <p className="mt-2 text-sm">Run an analysis to view your completeness score and extracted skills.</p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-between rounded-xl bg-indigo-50 p-4">
                <div>
                  <p className="text-xs font-bold uppercase text-indigo-700">Completeness Score</p>
                  <p className="text-3xl font-extrabold text-indigo-900">{analysis.completenessScore}%</p>
                </div>
                <Badge tone="emerald">{analysis.mode}</Badge>
              </div>

              <div>
                <p className="dash-label">Extracted Skills ({(analysis.extractedSkills || []).length})</p>
                <div className="flex flex-wrap gap-1.5">
                  {(analysis.extractedSkills || []).map((s) => <Badge key={s} tone="indigo">{s}</Badge>)}
                  {!(analysis.extractedSkills || []).length && <p className="text-xs text-slate-400">No known skill keywords detected.</p>}
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-slate-100 bg-slate-50 p-3 text-xs">
                  <p className="font-bold text-slate-700">Qualifications</p>
                  <p className="mt-1 text-slate-600">{(analysis.extractedQualifications || []).join(', ') || 'None detected'}</p>
                </div>
                <div className="rounded-xl border border-slate-100 bg-slate-50 p-3 text-xs">
                  <p className="font-bold text-slate-700">Certifications</p>
                  <p className="mt-1 text-slate-600">{(analysis.extractedCertifications || []).join(', ') || 'None detected'}</p>
                </div>
              </div>

              <div>
                <p className="dash-label">Missing Information & Recommendations</p>
                <ul className="space-y-1.5 text-xs text-slate-700">
                  {(analysis.suggestions || []).map((s) => (
                    <li key={s} className="flex items-start gap-2"><CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal-600" /> {s}</li>
                  ))}
                </ul>
              </div>
              <p className="text-[11px] text-slate-500">{analysis.note}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
