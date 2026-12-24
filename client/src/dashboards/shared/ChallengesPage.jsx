import React, { useEffect, useState } from 'react';
import { Code2, Send, Zap } from 'lucide-react';
import { supabase } from '../../services/supabaseClient';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { Badge, LoadingState, Modal, PageHeader } from '../../components/UIPrimitives';

export default function ChallengesPage() {
  const { user } = useAuth();
  const toast = useToast();
  const [challenges, setChallenges] = useState([]);
  const [selected, setSelected] = useState(null);
  const [url, setUrl] = useState('');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const { data } = await supabase.from('practical_challenges').select('*').order('deadline', { ascending: true });
        setChallenges(data || []);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const submitSolution = async (e) => {
    e.preventDefault();
    const { error } = await supabase.from('challenge_submissions').insert({
      challenge_id: selected.id,
      trainee_id: user?._id || user?.id,
      submission_url: url,
      solution_notes: notes,
    });
    if (error) toast.info('Sign in with a verified Supabase Auth account to persist submissions.');
    else toast.success(`Solution submitted for "${selected.title}" (+${selected.xp_reward} XP upon review)!`);
    setSelected(null);
    setUrl('');
    setNotes('');
  };

  if (loading) return <LoadingState label="Loading practical challenges..." />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Practical Skill Challenges"
        description="Real-world coding tasks, case studies, and problem-solving sprints awarding XP."
      />
      <div className="grid gap-5 md:grid-cols-3">
        {challenges.map((ch) => (
          <div key={ch.id} className="dash-card flex flex-col justify-between gap-4">
            <div>
              <div className="flex items-center justify-between gap-2">
                <Badge tone="indigo" className="capitalize">{ch.challenge_type.replace('_', ' ')}</Badge>
                <Badge tone="orange"><Zap className="h-3 w-3" /> {ch.xp_reward} XP</Badge>
              </div>
              <h3 className="mt-3 text-base font-extrabold text-slate-900">{ch.title}</h3>
              <p className="mt-1.5 text-sm text-slate-600">{ch.description}</p>
              <p className="mt-2 text-xs font-semibold text-[#2f9e73]">{ch.skill_tag} • {ch.difficulty}</p>
            </div>
            <button type="button" onClick={() => setSelected(ch)} className="btn-primary w-full !py-2 text-xs">
              <Code2 className="h-4 w-4" /> Submit Solution
            </button>
          </div>
        ))}
      </div>

      <Modal open={Boolean(selected)} onClose={() => setSelected(null)} title={selected?.title || 'Submit Solution'}>
        <form onSubmit={submitSolution} className="space-y-4">
          <div><label className="dash-label">GitHub / Document URL</label><input type="url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://github.com/..." className="dash-input" /></div>
          <div><label className="dash-label">Approach &amp; Solution Summary</label><textarea required rows={4} value={notes} onChange={(e) => setNotes(e.target.value)} className="dash-input" /></div>
          <button type="submit" className="btn-emerald w-full"><Send className="h-4 w-4" /> Submit Challenge</button>
        </form>
      </Modal>
    </div>
  );
}
