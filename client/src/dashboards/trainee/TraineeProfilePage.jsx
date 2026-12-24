import React, { useEffect, useState } from 'react';
import { FileUp, Plus, Save, Trash2, Upload } from 'lucide-react';
import api, { getErrorMessage, resolveMediaUrl } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { Avatar, Badge, LoadingState, PageHeader } from '../../components/UIPrimitives';

export default function TraineeProfilePage() {
  const { user, updateLocalUser } = useAuth();
  const toast = useToast();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [profile, setProfile] = useState({
    fullName: '',
    phone: '',
    institution: '',
    educationSummary: '',
    careerObjectives: '',
    technicalSkills: [],
    softSkills: [],
    professionalInterests: [],
    qualifications: [],
    workExperience: [],
    certifications: [],
    profilePhotoUrl: '',
    resumeUrl: '',
    resumeFileName: '',
    completionPercentage: 0,
  });

  const [newTechSkill, setNewTechSkill] = useState('');
  const [newSoftSkill, setNewSoftSkill] = useState('');
  const [newInterest, setNewInterest] = useState('');
  const [newQual, setNewQual] = useState({ degree: '', institution: '', year: '' });
  const [newExp, setNewExp] = useState({ role: '', organization: '', duration: '' });

  useEffect(() => {
    const load = async () => {
      try {
        const { data } = await api.get('/profile/trainee');
        const p = data.profile || {};
        setProfile({
          fullName: p.user?.fullName || user?.fullName || '',
          phone: p.user?.phone || user?.phone || '',
          institution: p.institution || '',
          educationSummary: p.educationSummary || '',
          careerObjectives: p.careerObjectives || '',
          technicalSkills: p.technicalSkills || [],
          softSkills: p.softSkills || [],
          professionalInterests: p.professionalInterests || [],
          qualifications: p.qualifications || [],
          workExperience: p.workExperience || [],
          certifications: p.certifications || [],
          profilePhotoUrl: p.profilePhotoUrl || p.user?.avatarUrl || '',
          resumeUrl: p.resumeUrl || '',
          resumeFileName: p.resumeFileName || '',
          completionPercentage: p.completionPercentage || 0,
        });
      } catch (err) {
        toast.error(getErrorMessage(err));
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { data } = await api.put('/profile/trainee', profile);
      setProfile((prev) => ({
        ...prev,
        completionPercentage: data.profile?.completionPercentage ?? prev.completionPercentage,
      }));
      updateLocalUser({ fullName: profile.fullName, phone: profile.phone });
      toast.success('Professional profile saved!');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleAvatarUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append('avatar', file);
    try {
      const { data } = await api.post('/profile/avatar', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setProfile((prev) => ({ ...prev, profilePhotoUrl: data.avatarUrl }));
      updateLocalUser({ avatarUrl: data.avatarUrl });
      toast.success('Profile photo updated!');
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleResumeUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append('resume', file);
    try {
      const { data } = await api.post('/profile/trainee/resume', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setProfile((prev) => ({
        ...prev,
        resumeUrl: data.resumeUrl,
        resumeFileName: data.resumeFileName,
      }));
      toast.success('Resume uploaded successfully!');
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const addChip = (field, value, setter) => {
    const v = value.trim();
    if (!v || profile[field].includes(v)) return;
    setProfile((prev) => ({ ...prev, [field]: [...prev[field], v] }));
    setter('');
  };

  const removeChip = (field, value) => {
    setProfile((prev) => ({ ...prev, [field]: prev[field].filter((x) => x !== value) }));
  };

  if (loading) return <LoadingState label="Loading your profile..." />;

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <PageHeader
        title="My Professional Profile"
        description="Showcase your skills, qualifications, experience, and resume."
        actions={
          <button type="submit" disabled={saving} className="btn-emerald">
            <Save className="h-4 w-4" /> {saving ? 'Saving...' : 'Save Changes'}
          </button>
        }
      />

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left Preview Card */}
        <div className="space-y-5 lg:col-span-4">
          <div className="dash-card text-center">
            <div className="flex justify-center">
              <Avatar name={profile.fullName} src={profile.profilePhotoUrl} size="xl" />
            </div>
            <label className="btn-secondary mt-4 cursor-pointer !py-1.5 text-xs">
              <Upload className="h-3.5 w-3.5" /> Upload Photo
              <input type="file" accept="image/*" onChange={handleAvatarUpload} className="hidden" />
            </label>
            <h2 className="mt-4 text-lg font-extrabold text-slate-900">{profile.fullName}</h2>
            <p className="text-xs text-slate-500">{user?.email}</p>
            {profile.institution && (
              <p className="mt-1 text-xs font-semibold text-indigo-600">{profile.institution}</p>
            )}
            <div className="mt-5 text-left">
              <div className="flex justify-between text-xs font-semibold">
                <span className="text-slate-500">Profile Strength</span>
                <span className="text-[#2f9e73]">{profile.completionPercentage}%</span>
              </div>
              <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-[#3aa17e]"
                  style={{ width: `${profile.completionPercentage}%` }}
                />
              </div>
            </div>
          </div>

          {/* Resume upload */}
          <div className="dash-card">
            <h3 className="text-sm font-bold text-slate-900">Resume / CV</h3>
            <p className="mt-1 text-xs text-slate-500">Upload PDF or DOC/DOCX resume.</p>
            <label className="btn-secondary mt-3 w-full cursor-pointer">
              <FileUp className="h-4 w-4" /> Choose Resume File
              <input
                type="file"
                accept=".pdf,.doc,.docx"
                onChange={handleResumeUpload}
                className="hidden"
              />
            </label>
            {profile.resumeUrl && (
              <a
                href={resolveMediaUrl(profile.resumeUrl)}
                target="_blank"
                rel="noreferrer"
                className="mt-3 block truncate rounded-xl bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700 hover:underline"
              >
                View: {profile.resumeFileName || 'Uploaded Resume'}
              </a>
            )}
          </div>
        </div>

        {/* Right Edit Sections */}
        <div className="space-y-5 lg:col-span-8">
          <div className="dash-card grid gap-4 sm:grid-cols-2">
            <div>
              <label className="dash-label">Full Name</label>
              <input
                type="text"
                value={profile.fullName}
                onChange={(e) => setProfile((p) => ({ ...p, fullName: e.target.value }))}
                className="dash-input"
              />
            </div>
            <div>
              <label className="dash-label">Phone Number</label>
              <input
                type="text"
                value={profile.phone}
                onChange={(e) => setProfile((p) => ({ ...p, phone: e.target.value }))}
                className="dash-input"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="dash-label">Institution / Organization</label>
              <input
                type="text"
                value={profile.institution}
                onChange={(e) => setProfile((p) => ({ ...p, institution: e.target.value }))}
                className="dash-input"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="dash-label">Career Objectives</label>
              <textarea
                rows={3}
                value={profile.careerObjectives}
                onChange={(e) => setProfile((p) => ({ ...p, careerObjectives: e.target.value }))}
                className="dash-input"
              />
            </div>
          </div>

          {/* Skills & Interests */}
          <div className="dash-card space-y-5">
            {[
              { label: 'Technical Skills', field: 'technicalSkills', value: newTechSkill, setter: setNewTechSkill, tone: 'indigo' },
              { label: 'Soft Skills', field: 'softSkills', value: newSoftSkill, setter: setNewSoftSkill, tone: 'emerald' },
              { label: 'Professional Interests', field: 'professionalInterests', value: newInterest, setter: setNewInterest, tone: 'orange' },
            ].map((group) => (
              <div key={group.field}>
                <label className="dash-label">{group.label}</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={group.value}
                    onChange={(e) => group.setter(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addChip(group.field, group.value, group.setter);
                      }
                    }}
                    placeholder={`Add ${group.label.toLowerCase()}...`}
                    className="dash-input"
                  />
                  <button
                    type="button"
                    onClick={() => addChip(group.field, group.value, group.setter)}
                    className="btn-secondary shrink-0"
                  >
                    <Plus className="h-4 w-4" /> Add
                  </button>
                </div>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {profile[group.field].map((item) => (
                    <Badge key={item} tone={group.tone}>
                      {item}
                      <button
                        type="button"
                        onClick={() => removeChip(group.field, item)}
                        className="ml-1 hover:text-rose-600"
                      >
                        ×
                      </button>
                    </Badge>
                  ))}
                </div>
              </div>
            ))}
          </div>

          {/* Qualifications */}
          <div className="dash-card">
            <h3 className="mb-3 text-sm font-bold text-slate-900">Educational Qualifications</h3>
            <div className="mb-3 space-y-2">
              {profile.qualifications.map((q, idx) => (
                <div key={idx} className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-2.5 text-sm">
                  <div>
                    <span className="font-bold text-slate-900">{q.degree}</span>
                    <span className="text-slate-500"> — {q.institution} {q.year ? `(${q.year})` : ''}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setProfile((p) => ({
                        ...p,
                        qualifications: p.qualifications.filter((_, i) => i !== idx),
                      }))
                    }
                    className="text-slate-400 hover:text-rose-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
            <div className="grid gap-2 sm:grid-cols-4">
              <input
                type="text"
                placeholder="Degree"
                value={newQual.degree}
                onChange={(e) => setNewQual((q) => ({ ...q, degree: e.target.value }))}
                className="dash-input"
              />
              <input
                type="text"
                placeholder="Institution"
                value={newQual.institution}
                onChange={(e) => setNewQual((q) => ({ ...q, institution: e.target.value }))}
                className="dash-input sm:col-span-2"
              />
              <button
                type="button"
                onClick={() => {
                  if (!newQual.degree || !newQual.institution) return;
                  setProfile((p) => ({ ...p, qualifications: [...p.qualifications, newQual] }));
                  setNewQual({ degree: '', institution: '', year: '' });
                }}
                className="btn-secondary"
              >
                <Plus className="h-4 w-4" /> Add
              </button>
            </div>
          </div>

          {/* Work Experience */}
          <div className="dash-card">
            <h3 className="mb-3 text-sm font-bold text-slate-900">Work Experience</h3>
            <div className="mb-3 space-y-2">
              {profile.workExperience.map((exp, idx) => (
                <div key={idx} className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-2.5 text-sm">
                  <div>
                    <span className="font-bold text-slate-900">{exp.role}</span>
                    <span className="text-slate-500"> @ {exp.organization} {exp.duration ? `(${exp.duration})` : ''}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setProfile((p) => ({
                        ...p,
                        workExperience: p.workExperience.filter((_, i) => i !== idx),
                      }))
                    }
                    className="text-slate-400 hover:text-rose-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
            <div className="grid gap-2 sm:grid-cols-4">
              <input
                type="text"
                placeholder="Role"
                value={newExp.role}
                onChange={(e) => setNewExp((x) => ({ ...x, role: e.target.value }))}
                className="dash-input"
              />
              <input
                type="text"
                placeholder="Organization"
                value={newExp.organization}
                onChange={(e) => setNewExp((x) => ({ ...x, organization: e.target.value }))}
                className="dash-input"
              />
              <input
                type="text"
                placeholder="Duration"
                value={newExp.duration}
                onChange={(e) => setNewExp((x) => ({ ...x, duration: e.target.value }))}
                className="dash-input"
              />
              <button
                type="button"
                onClick={() => {
                  if (!newExp.role || !newExp.organization) return;
                  setProfile((p) => ({ ...p, workExperience: [...p.workExperience, newExp] }));
                  setNewExp({ role: '', organization: '', duration: '' });
                }}
                className="btn-secondary"
              >
                <Plus className="h-4 w-4" /> Add
              </button>
            </div>
          </div>
        </div>
      </div>
    </form>
  );
}
