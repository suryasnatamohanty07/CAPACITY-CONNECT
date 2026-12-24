import React, { useEffect, useState } from 'react';
import { Calendar, Search, Star, UserPlus } from 'lucide-react';
import { supabase } from '../../services/supabaseClient';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { useToast } from '../../context/ToastContext';
import { Avatar, Badge, LoadingState, Modal, PageHeader } from '../../components/UIPrimitives';

const LANG_LABEL = { en: 'English', hi: 'Hindi', or: 'Odia' };

export default function FindMentorPage({ mode = 'trainee' }) {
  const { user } = useAuth();
  const { language } = useLanguage();
  const toast = useToast();
  const [mentors, setMentors] = useState([]);
  const [profiles, setProfiles] = useState({});
  const [goalText, setGoalText] = useState('Artificial Intelligence Machine Learning Python');
  const [search, setSearch] = useState('');
  const [langFilter, setLangFilter] = useState('All');
  const [selected, setSelected] = useState(null);
  const [reqGoal, setReqGoal] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const [{ data: mData }, { data: pData }] = await Promise.all([
          supabase.from('mentor_profiles').select('*'),
          supabase.from('profiles').select('id, full_name, email, avatar_url').eq('role', 'trainer'),
        ]);
        setMentors(mData || []);
        const map = {};
        (pData || []).forEach((p) => { map[p.id] = p; });
        setProfiles(map);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const targetTokens = goalText.toLowerCase().split(/\s+/).filter((w) => w.length > 2);
  const userLang = LANG_LABEL[language] || 'English';

  const ranked = mentors
    .map((m) => {
      const expText = (m.expertise || []).join(' ').toLowerCase();
      const matched = targetTokens.filter((t) => expText.includes(t));
      const skillScore = targetTokens.length ? (matched.length / targetTokens.length) * 50 : 25;
      const expScore = Math.min((m.experience_years || 0) / 10, 1) * 25;
      const langScore = (m.languages || []).includes(userLang) ? 15 : 5;
      const rateScore = (Number(m.rating || 4.5) / 5) * 10;
      const score = Math.round(Math.min(100, skillScore + expScore + langScore + rateScore));
      return {
        ...m,
        profile: profiles[m.profile_id] || { full_name: 'Senior Mentor' },
        matchScore: score,
        reason: matched.length
          ? `Matches goals (${matched.slice(0, 3).join(', ')}), ${m.experience_years} yrs exp, rating ${m.rating}.`
          : `${m.experience_years} yrs exp • Speaks ${(m.languages || []).join(', ')}.`,
      };
    })
    .filter((m) =>
      (langFilter === 'All' || (m.languages || []).includes(langFilter)) &&
      (!search || m.profile.full_name.toLowerCase().includes(search.toLowerCase()) || (m.expertise || []).join(' ').toLowerCase().includes(search.toLowerCase()))
    )
    .sort((a, b) => b.matchScore - a.matchScore);

  const sendRequest = async (e) => {
    e.preventDefault();
    const { error } = await supabase.from('mentorship_requests').insert({
      mentor_id: selected.id,
      mentee_id: user?._id || user?.id,
      learning_goals: reqGoal,
      match_score: selected.matchScore,
      match_reason: selected.reason,
      status: 'pending',
    });
    if (error) {
      toast.error('Sign in with a verified Supabase Auth account to persist mentorship requests.');
    } else {
      toast.success(`Mentorship request sent to ${selected.profile.full_name}!`);
    }
    setSelected(null);
    setReqGoal('');
  };

  if (loading) return <LoadingState label="Matching available mentors..." />;

  return (
    <div className="space-y-6">
      <PageHeader
        title={mode === 'admin' ? 'Mentor Directory & Monitoring' : mode === 'trainer' ? 'Mentor Activities' : 'Find a Mentor (AI Matching)'}
        description="Transparent mentor ranking scored by career goals (50%), experience (25%), preferred language (15%), and ratings (10%)."
      />

      <div className="dash-card grid gap-3 md:grid-cols-12">
        <div className="md:col-span-5">
          <label className="dash-label">Your Learning / Career Goal</label>
          <input value={goalText} onChange={(e) => setGoalText(e.target.value)} className="dash-input" placeholder="e.g. Cloud Kubernetes AWS or AI Python..." />
        </div>
        <div className="relative md:col-span-4">
          <label className="dash-label">Search Expertise / Name</label>
          <Search className="pointer-events-none absolute left-3 top-[38px] h-4 w-4 text-slate-400" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} className="dash-input pl-9" placeholder="Filter mentors..." />
        </div>
        <div className="md:col-span-3">
          <label className="dash-label">Language</label>
          <select value={langFilter} onChange={(e) => setLangFilter(e.target.value)} className="dash-input">
            <option value="All">All Languages</option>
            <option value="English">English</option>
            <option value="Hindi">Hindi</option>
            <option value="Odia">Odia</option>
          </select>
        </div>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        {ranked.map((m, idx) => (
          <div key={m.id} className={`dash-card flex flex-col justify-between gap-4 ${idx === 0 ? 'border-2 border-[#3aa17e]' : ''}`}>
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                <Avatar name={m.profile.full_name} src={m.profile.avatar_url} size="md" />
                <div>
                  <h3 className="text-base font-extrabold text-slate-900">{m.profile.full_name}</h3>
                  <p className="text-xs font-semibold text-[#2f9e73]">{m.headline}</p>
                  <p className="mt-1 flex items-center gap-2 text-xs text-slate-500">
                    <span className="inline-flex items-center gap-0.5 text-amber-600 font-bold"><Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" /> {m.rating}</span>
                    <span>• {m.experience_years} yrs</span>
                    <span>• {(m.languages || []).join(', ')}</span>
                  </p>
                </div>
              </div>
              <div className="rounded-xl bg-indigo-50 px-3 py-1.5 text-center">
                <p className="font-display-bold text-lg text-indigo-700">{m.matchScore}%</p>
                <p className="text-[10px] font-bold uppercase text-indigo-500">Match</p>
              </div>
            </div>

            <p className="text-sm text-slate-600">{m.bio}</p>
            <p className="rounded-xl bg-slate-50 px-3 py-2 text-xs text-slate-600"><strong>Why recommended:</strong> {m.reason}</p>

            <div className="flex flex-wrap gap-1.5">
              {(m.expertise || []).map((ex) => <Badge key={ex} tone="indigo">{ex}</Badge>)}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
              <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                <Calendar className="h-3.5 w-3.5 text-[#3aa17e]" /> {m.availability_summary}
              </span>
              {mode === 'trainee' && (
                <button type="button" onClick={() => setSelected(m)} className="btn-emerald !py-1.5 !px-3.5 text-xs">
                  <UserPlus className="h-3.5 w-3.5" /> Request Mentorship
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      <Modal open={Boolean(selected)} onClose={() => setSelected(null)} title={`Request Mentorship — ${selected?.profile?.full_name || ''}`}>
        <form onSubmit={sendRequest} className="space-y-4">
          <p className="text-xs text-slate-500">Match Score: <strong>{selected?.matchScore}%</strong> — {selected?.reason}</p>
          <div>
            <label className="dash-label">Describe Your Learning Goals</label>
            <textarea required rows={3} value={reqGoal} onChange={(e) => setReqGoal(e.target.value)} placeholder="What skills, projects, or career goals do you want help with?" className="dash-input" />
          </div>
          <button type="submit" className="btn-orange w-full">Send Request</button>
        </form>
      </Modal>
    </div>
  );
}
