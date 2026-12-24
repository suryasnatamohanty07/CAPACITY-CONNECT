import React, { useEffect, useState } from 'react';
import api, { getErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { Avatar, Badge, LoadingState, PageHeader } from '../../components/UIPrimitives';

export default function AdminProfilesPage({ type = 'trainees' }) {
  const toast = useToast();
  const [profiles, setProfiles] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const { data } = await api.get(`/admin/profiles/${type}`);
        setProfiles(data.profiles || []);
      } catch (err) {
        toast.error(getErrorMessage(err));
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [type]);

  if (loading) return <LoadingState label={`Loading ${type}...`} />;

  return (
    <div>
      <PageHeader
        title={type === 'trainers' ? 'Trainer Directory' : 'Trainee Directory'}
        description={
          type === 'trainers'
            ? 'Inspect verified trainer expertise, skills, qualifications, and years of experience.'
            : 'View professional trainee profiles, skills, and institutions.'
        }
      />
      <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {profiles.map((p) => (
          <div key={p._id} className="dash-card space-y-3">
            <div className="flex items-center gap-3">
              <Avatar name={p.user?.fullName} src={p.profilePhotoUrl || p.user?.avatarUrl} size="md" />
              <div className="min-w-0">
                <h3 className="truncate font-bold text-slate-900">{p.user?.fullName}</h3>
                <p className="truncate text-xs text-slate-500">{p.user?.email}</p>
              </div>
            </div>
            {type === 'trainers' ? (
              <div className="text-xs text-slate-600">
                <p className="font-semibold text-[#2f9e73]">{p.designation} • {p.experienceYears} yrs</p>
                <p className="mt-1 line-clamp-2">{p.bio}</p>
              </div>
            ) : (
              <div className="text-xs text-slate-600">
                <p className="font-semibold text-indigo-600">{p.institution || 'Learner'}</p>
                <p className="mt-1 line-clamp-2">{p.careerObjectives}</p>
              </div>
            )}
            <div className="flex flex-wrap gap-1.5">
              {(p.technicalSkills || []).slice(0, 5).map((s) => (
                <Badge key={s} tone="indigo">{s}</Badge>
              ))}
            </div>
            <div className="flex items-center justify-between border-t border-slate-100 pt-2.5 text-xs">
              <Badge tone={p.user?.approvalStatus === 'approved' ? 'emerald' : 'orange'} className="capitalize">
                {p.user?.approvalStatus}
              </Badge>
              {type === 'trainees' && (
                <span className="font-semibold text-slate-500">Profile: {p.completionPercentage || 0}%</span>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
