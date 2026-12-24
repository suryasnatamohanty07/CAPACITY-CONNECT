import React, { useEffect, useState } from 'react';
import { Plus, Save, Trash2, Upload } from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { Avatar, Badge, LoadingState, PageHeader } from '../../components/UIPrimitives';

export default function TrainerProfilePage() {
  const { user, updateLocalUser } = useAuth();
  const toast = useToast();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [profile, setProfile] = useState({
    fullName: '',
    phone: '',
    designation: 'Senior Trainer',
    experienceYears: 0,
    professionalExperience: '',
    bio: '',
    areasOfExpertise: [],
    technicalSkills: [],
    softSkills: [],
    subjectsTaught: [],
    qualifications: [],
    certifications: [],
    profilePhotoUrl: '',
  });

  const [inputs, setInputs] = useState({
    areasOfExpertise: '',
    technicalSkills: '',
    softSkills: '',
    subjectsTaught: '',
  });
  const [newQual, setNewQual] = useState({ degree: '', institution: '', year: '' });
  const [newCert, setNewCert] = useState({ title: '', issuer: '', year: '' });

  useEffect(() => {
    const load = async () => {
      try {
        const { data } = await api.get('/profile/trainer');
        const p = data.profile || {};
        setProfile({
          fullName: p.user?.fullName || user?.fullName || '',
          phone: p.user?.phone || user?.phone || '',
          designation: p.designation || 'Senior Trainer',
          experienceYears: p.experienceYears || 0,
          professionalExperience: p.professionalExperience || '',
          bio: p.bio || '',
          areasOfExpertise: p.areasOfExpertise || [],
          technicalSkills: p.technicalSkills || [],
          softSkills: p.softSkills || [],
          subjectsTaught: p.subjectsTaught || [],
          qualifications: p.qualifications || [],
          certifications: p.certifications || [],
          profilePhotoUrl: p.profilePhotoUrl || p.user?.avatarUrl || '',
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
      await api.put('/profile/trainer', profile);
      updateLocalUser({ fullName: profile.fullName, phone: profile.phone });
      toast.success('Trainer profile updated (synced with Competency Mapping!).');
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
      setProfile((p) => ({ ...p, profilePhotoUrl: data.avatarUrl }));
      updateLocalUser({ avatarUrl: data.avatarUrl });
      toast.success('Photo updated!');
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const addChip = (field) => {
    const val = inputs[field].trim();
    if (!val || profile[field].includes(val)) return;
    setProfile((p) => ({ ...p, [field]: [...p[field], val] }));
    setInputs((i) => ({ ...i, [field]: '' }));
  };

  if (loading) return <LoadingState label="Loading trainer profile..." />;

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <PageHeader
        title="Trainer Profile & Competency Data"
        description="Your skills, qualifications, experience, and certifications power the Admin Competency Mapping engine."
        actions={
          <button type="submit" disabled={saving} className="btn-emerald">
            <Save className="h-4 w-4" /> {saving ? 'Saving...' : 'Save Profile'}
          </button>
        }
      />

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="dash-card h-fit text-center lg:col-span-4">
          <div className="flex justify-center">
            <Avatar name={profile.fullName} src={profile.profilePhotoUrl} size="xl" />
          </div>
          <label className="btn-secondary mt-4 cursor-pointer !py-1.5 text-xs">
            <Upload className="h-3.5 w-3.5" /> Change Photo
            <input type="file" accept="image/*" onChange={handleAvatarUpload} className="hidden" />
          </label>
          <h2 className="mt-4 text-lg font-extrabold text-slate-900">{profile.fullName}</h2>
          <p className="text-xs font-semibold text-[#2f9e73]">{profile.designation}</p>
          <p className="mt-1 text-xs text-slate-500">{profile.experienceYears} years experience</p>
        </div>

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
              <label className="dash-label">Designation</label>
              <input
                type="text"
                value={profile.designation}
                onChange={(e) => setProfile((p) => ({ ...p, designation: e.target.value }))}
                className="dash-input"
              />
            </div>
            <div>
              <label className="dash-label">Years of Experience</label>
              <input
                type="number"
                min={0}
                max={60}
                value={profile.experienceYears}
                onChange={(e) => setProfile((p) => ({ ...p, experienceYears: Number(e.target.value) }))}
                className="dash-input"
              />
            </div>
            <div>
              <label className="dash-label">Phone</label>
              <input
                type="text"
                value={profile.phone}
                onChange={(e) => setProfile((p) => ({ ...p, phone: e.target.value }))}
                className="dash-input"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="dash-label">Professional Bio</label>
              <textarea
                rows={3}
                value={profile.bio}
                onChange={(e) => setProfile((p) => ({ ...p, bio: e.target.value }))}
                className="dash-input"
              />
            </div>
          </div>

          <div className="dash-card space-y-4">
            {[
              { field: 'technicalSkills', label: 'Technical Skills', tone: 'indigo' },
              { field: 'areasOfExpertise', label: 'Areas of Expertise', tone: 'emerald' },
              { field: 'subjectsTaught', label: 'Subjects Taught', tone: 'orange' },
              { field: 'softSkills', label: 'Soft Skills', tone: 'sky' },
            ].map((g) => (
              <div key={g.field}>
                <label className="dash-label">{g.label}</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={inputs[g.field]}
                    onChange={(e) => setInputs((i) => ({ ...i, [g.field]: e.target.value }))}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addChip(g.field);
                      }
                    }}
                    placeholder={`Add ${g.label.toLowerCase()}...`}
                    className="dash-input"
                  />
                  <button type="button" onClick={() => addChip(g.field)} className="btn-secondary">
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
                <div className="mt-2 flex flex-wrap gap-2">
                  {profile[g.field].map((item) => (
                    <Badge key={item} tone={g.tone}>
                      {item}
                      <button
                        type="button"
                        onClick={() =>
                          setProfile((p) => ({ ...p, [g.field]: p[g.field].filter((x) => x !== item) }))
                        }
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

          <div className="dash-card space-y-4">
            <h3 className="text-sm font-bold text-slate-900">Qualifications</h3>
            {profile.qualifications.map((q, idx) => (
              <div key={idx} className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-sm">
                <span><strong>{q.degree}</strong> — {q.institution} {q.year}</span>
                <button
                  type="button"
                  onClick={() =>
                    setProfile((p) => ({ ...p, qualifications: p.qualifications.filter((_, i) => i !== idx) }))
                  }
                  className="text-slate-400 hover:text-rose-600"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
            <div className="grid gap-2 sm:grid-cols-3">
              <input
                type="text"
                placeholder="Degree (e.g. Ph.D AI)"
                value={newQual.degree}
                onChange={(e) => setNewQual((q) => ({ ...q, degree: e.target.value }))}
                className="dash-input"
              />
              <input
                type="text"
                placeholder="Institution"
                value={newQual.institution}
                onChange={(e) => setNewQual((q) => ({ ...q, institution: e.target.value }))}
                className="dash-input"
              />
              <button
                type="button"
                onClick={() => {
                  if (!newQual.degree) return;
                  setProfile((p) => ({ ...p, qualifications: [...p.qualifications, newQual] }));
                  setNewQual({ degree: '', institution: '', year: '' });
                }}
                className="btn-secondary"
              >
                + Add Qualification
              </button>
            </div>
          </div>

          <div className="dash-card space-y-4">
            <h3 className="text-sm font-bold text-slate-900">Certifications</h3>
            {profile.certifications.map((c, idx) => (
              <div key={idx} className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-sm">
                <span><strong>{c.title}</strong> — {c.issuer} {c.year}</span>
                <button
                  type="button"
                  onClick={() =>
                    setProfile((p) => ({ ...p, certifications: p.certifications.filter((_, i) => i !== idx) }))
                  }
                  className="text-slate-400 hover:text-rose-600"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
            <div className="grid gap-2 sm:grid-cols-3">
              <input
                type="text"
                placeholder="Certification Title"
                value={newCert.title}
                onChange={(e) => setNewCert((c) => ({ ...c, title: e.target.value }))}
                className="dash-input"
              />
              <input
                type="text"
                placeholder="Issuer"
                value={newCert.issuer}
                onChange={(e) => setNewCert((c) => ({ ...c, issuer: e.target.value }))}
                className="dash-input"
              />
              <button
                type="button"
                onClick={() => {
                  if (!newCert.title) return;
                  setProfile((p) => ({ ...p, certifications: [...p.certifications, newCert] }));
                  setNewCert({ title: '', issuer: '', year: '' });
                }}
                className="btn-secondary"
              >
                + Add Certification
              </button>
            </div>
          </div>
        </div>
      </div>
    </form>
  );
}
