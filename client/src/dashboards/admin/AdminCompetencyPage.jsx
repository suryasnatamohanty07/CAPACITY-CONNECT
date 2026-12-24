import React, { useEffect, useState } from 'react';
import { CheckCircle2, Plus, Search, Sparkles, XCircle } from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { Avatar, Badge, LoadingState, Modal, PageHeader } from '../../components/UIPrimitives';

export default function AdminCompetencyPage() {
  const toast = useToast();
  const [mappings, setMappings] = useState([]);
  const [selectedSubject, setSelectedSubject] = useState('');
  const [customSkills, setCustomSkills] = useState('');
  const [recommendations, setRecommendations] = useState([]);
  const [activeMapping, setActiveMapping] = useState(null);
  const [loading, setLoading] = useState(true);
  const [evaluating, setEvaluating] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [newMap, setNewMap] = useState({
    subject: '',
    description: '',
    requiredSkills: '',
    preferredQualifications: '',
    minExperienceYears: 3,
    relevantCertifications: '',
  });

  const loadMappings = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/admin/competency/mappings');
      const list = data.mappings || [];
      setMappings(list);
      if (list.length > 0 && !selectedSubject) {
        setSelectedSubject(list[0].subject);
        runEvaluation(list[0].subject, '');
      }
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const runEvaluation = async (subject, skillsText) => {
    setEvaluating(true);
    try {
      const { data } = await api.get('/admin/competency/recommend', {
        params: {
          subject: subject || undefined,
          skills: skillsText || undefined,
        },
      });
      setRecommendations(data.recommendations || []);
      setActiveMapping(data.mapping || null);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setEvaluating(false);
    }
  };

  useEffect(() => {
    loadMappings();
  }, []);

  const handleSaveMapping = async (e) => {
    e.preventDefault();
    try {
      await api.post('/admin/competency/mappings', {
        subject: newMap.subject,
        description: newMap.description,
        requiredSkills: newMap.requiredSkills.split(',').map((s) => s.trim()).filter(Boolean),
        preferredQualifications: newMap.preferredQualifications.split(',').map((s) => s.trim()).filter(Boolean),
        minExperienceYears: Number(newMap.minExperienceYears || 2),
        relevantCertifications: newMap.relevantCertifications.split(',').map((s) => s.trim()).filter(Boolean),
      });
      toast.success('Subject competency mapping saved!');
      setModalOpen(false);
      setSelectedSubject(newMap.subject);
      setNewMap({
        subject: '',
        description: '',
        requiredSkills: '',
        preferredQualifications: '',
        minExperienceYears: 3,
        relevantCertifications: '',
      });
      loadMappings();
      runEvaluation(newMap.subject, '');
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Trainer Competency Mapping"
        description="Transparent weighted algorithm matching real trainer profiles to subject requirements."
        actions={
          <button type="button" onClick={() => setModalOpen(true)} className="btn-orange !py-2.5 !px-5 text-xs">
            <Plus className="h-4 w-4" /> Add Subject Mapping
          </button>
        }
      />

      {/* Transparent Weights Banner */}
      <div className="bg-chalk-grid rounded-3xl p-6 text-white shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Sparkles className="h-6 w-6 text-[#f9b932]" />
            <div>
              <h2 className="text-base font-extrabold uppercase tracking-wide text-[#fff1ce]">
                Deterministic Weighted Scoring Formula
              </h2>
              <p className="text-xs text-slate-300">
                Computed live from database trainer records — zero random or hardcoded scores.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2 text-xs font-bold">
            <span className="rounded-full bg-[#3aa17e]/25 px-3 py-1 text-[#5ee3b4]">Skills: 40%</span>
            <span className="rounded-full bg-[#4f8fc9]/25 px-3 py-1 text-sky-200">Qualifications: 25%</span>
            <span className="rounded-full bg-[#f58a1f]/25 px-3 py-1 text-amber-200">Experience: 20%</span>
            <span className="rounded-full bg-indigo-500/25 px-3 py-1 text-indigo-200">Certifications: 15%</span>
          </div>
        </div>
      </div>

      {/* Subject Search & Selector */}
      <div className="dash-card grid gap-4 md:grid-cols-12">
        <div className="md:col-span-5">
          <label className="dash-label">Select Subject Benchmark</label>
          <select
            value={selectedSubject}
            onChange={(e) => {
              setSelectedSubject(e.target.value);
              setCustomSkills('');
              if (e.target.value) runEvaluation(e.target.value, '');
            }}
            className="dash-input"
          >
            <option value="">— Custom Skill Query —</option>
            {mappings.map((m) => (
              <option key={m._id} value={m.subject}>
                {m.subject}
              </option>
            ))}
          </select>
        </div>
        <div className="md:col-span-5">
          <label className="dash-label">Or Search by Required Skills (comma separated)</label>
          <input
            type="text"
            value={customSkills}
            onChange={(e) => setCustomSkills(e.target.value)}
            placeholder="e.g. Python, Deep Learning, NLP"
            className="dash-input"
          />
        </div>
        <div className="flex items-end md:col-span-2">
          <button
            type="button"
            onClick={() => runEvaluation(customSkills ? '' : selectedSubject, customSkills)}
            className="btn-primary w-full"
          >
            <Search className="h-4 w-4" /> Rank
          </button>
        </div>
      </div>

      {/* Active benchmark summary */}
      {activeMapping && (
        <div className="rounded-2xl border border-indigo-100 bg-indigo-50/50 p-4 text-sm">
          <p className="font-bold text-indigo-950">
            Active Criteria: <span className="text-indigo-600">{activeMapping.subject}</span>
          </p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {(activeMapping.requiredSkills || []).map((s) => (
              <Badge key={s} tone="indigo">{s}</Badge>
            ))}
          </div>
        </div>
      )}

      {/* Ranked Trainer Recommendations */}
      {loading || evaluating ? (
        <LoadingState label="Scoring trainer profiles..." />
      ) : (
        <div className="space-y-4">
          {recommendations.map((rec, idx) => (
            <div
              key={rec.trainerId}
              className={`dash-card transition ${idx === 0 ? 'border-2 border-[#3aa17e] bg-emerald-50/15' : ''}`}
            >
              <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                <div className="flex items-start gap-4">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#1d1e1b] font-display-bold text-base text-[#fff1ce]">
                    #{idx + 1}
                  </div>
                  <Avatar name={rec.trainerName} src={rec.avatarUrl} size="md" />
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-extrabold text-slate-900">{rec.trainerName}</h3>
                      <Badge
                        tone={
                          rec.suitabilityScore >= 75
                            ? 'emerald'
                            : rec.suitabilityScore >= 50
                              ? 'sky'
                              : rec.suitabilityScore >= 25
                                ? 'orange'
                                : 'slate'
                        }
                      >
                        {rec.tier}
                      </Badge>
                    </div>
                    <p className="text-xs font-semibold text-slate-500">
                      {rec.designation} • {rec.experienceYears} years experience
                    </p>
                    <p className="mt-1.5 text-sm text-slate-700">{rec.explanation}</p>
                  </div>
                </div>

                {/* Suitability Score Circle / Meter */}
                <div className="min-w-[170px] rounded-2xl bg-slate-50 p-3.5 text-center">
                  <p className="text-xs font-semibold uppercase text-slate-500">Suitability Score</p>
                  <p
                    className={`font-display-bold text-3xl ${
                      rec.suitabilityScore >= 75
                        ? 'text-[#2f9e73]'
                        : rec.suitabilityScore >= 50
                          ? 'text-indigo-600'
                          : 'text-[#f58a1f]'
                    }`}
                  >
                    {rec.suitabilityScore}%
                  </p>
                  <div className="mt-1.5 flex justify-between text-[10px] font-semibold text-slate-500">
                    <span>S:{rec.breakdown.skills}</span>
                    <span>Q:{rec.breakdown.qualifications}</span>
                    <span>E:{rec.breakdown.experience}</span>
                    <span>C:{rec.breakdown.certifications}</span>
                  </div>
                </div>
              </div>

              {/* Matched & Missing Skills */}
              <div className="mt-4 grid gap-3 border-t border-slate-100 pt-3 sm:grid-cols-2">
                <div>
                  <p className="mb-1.5 flex items-center gap-1 text-xs font-bold text-emerald-700">
                    <CheckCircle2 className="h-3.5 w-3.5" /> Matched Skills ({rec.matchedSkills.length})
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {rec.matchedSkills.length > 0 ? (
                      rec.matchedSkills.map((s) => (
                        <Badge key={s} tone="emerald">{s}</Badge>
                      ))
                    ) : (
                      <span className="text-xs text-slate-400">None</span>
                    )}
                  </div>
                </div>
                <div>
                  <p className="mb-1.5 flex items-center gap-1 text-xs font-bold text-rose-600">
                    <XCircle className="h-3.5 w-3.5" /> Missing Skills ({rec.missingSkills.length})
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {rec.missingSkills.length > 0 ? (
                      rec.missingSkills.map((s) => (
                        <Badge key={s} tone="rose">{s}</Badge>
                      ))
                    ) : (
                      <span className="text-xs font-semibold text-emerald-600">Complete skill match!</span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add Subject Mapping Modal */}
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Create / Update Subject Mapping">
        <form onSubmit={handleSaveMapping} className="space-y-4">
          <div>
            <label className="dash-label">Subject Name</label>
            <input
              required
              type="text"
              value={newMap.subject}
              onChange={(e) => setNewMap((m) => ({ ...m, subject: e.target.value }))}
              placeholder="e.g. Generative AI Engineering"
              className="dash-input"
            />
          </div>
          <div>
            <label className="dash-label">Required Skills (comma separated)</label>
            <input
              required
              type="text"
              value={newMap.requiredSkills}
              onChange={(e) => setNewMap((m) => ({ ...m, requiredSkills: e.target.value }))}
              placeholder="Python, Machine Learning, NLP, PyTorch"
              className="dash-input"
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="dash-label">Preferred Qualifications</label>
              <input
                type="text"
                value={newMap.preferredQualifications}
                onChange={(e) => setNewMap((m) => ({ ...m, preferredQualifications: e.target.value }))}
                placeholder="Ph.D, M.Tech"
                className="dash-input"
              />
            </div>
            <div>
              <label className="dash-label">Min Experience (Years)</label>
              <input
                type="number"
                min={0}
                value={newMap.minExperienceYears}
                onChange={(e) => setNewMap((m) => ({ ...m, minExperienceYears: Number(e.target.value) }))}
                className="dash-input"
              />
            </div>
          </div>
          <div>
            <label className="dash-label">Relevant Certifications (comma separated)</label>
            <input
              type="text"
              value={newMap.relevantCertifications}
              onChange={(e) => setNewMap((m) => ({ ...m, relevantCertifications: e.target.value }))}
              placeholder="AWS, Deep Learning, CISSP"
              className="dash-input"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" className="btn-emerald">
              Save Mapping
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
