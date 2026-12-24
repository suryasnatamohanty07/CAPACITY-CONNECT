import React, { useEffect, useState } from 'react';
import { Clock, Send, Users, Wifi, WifiOff } from 'lucide-react';
import { supabase } from '../../services/supabaseClient';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { Badge, LoadingState, PageHeader } from '../../components/UIPrimitives';

export default function StudyGroupsPage() {
  const { user } = useAuth();
  const toast = useToast();
  const [groups, setGroups] = useState([]);
  const [active, setActive] = useState(null);
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const on = () => setIsOnline(true);
    const off = () => setIsOnline(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => { window.removeEventListener('online', on); window.removeEventListener('offline', off); };
  }, []);

  const loadMessages = async (groupId) => {
    const { data } = await supabase.from('group_messages').select('*').eq('group_id', groupId).order('created_at', { ascending: true });
    setMessages(data || []);
  };

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const { data } = await supabase.from('study_groups').select('*').order('name');
        const list = data || [];
        setGroups(list);
        if (list.length > 0) {
          setActive(list[0]);
          loadMessages(list[0].id);
        }
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const postMessage = async (e) => {
    e.preventDefault();
    if (!text.trim() || !active) return;
    const { error } = await supabase.from('group_messages').insert({
      group_id: active.id,
      author_name: user?.fullName || 'Learner',
      author_role: user?.role || 'trainee',
      message: text.trim(),
    });
    if (error) toast.info('Sign in with a verified Supabase Auth account to post live group messages.');
    else { setText(''); loadMessages(active.id); }
  };

  if (loading) return <LoadingState label="Loading collaborative study groups..." />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Collaborative Study Groups & Workload Balancer"
        description="Peer cohorts, offline readiness indicator, and balanced weekly learning plan guidance."
        actions={
          <Badge tone={isOnline ? 'emerald' : 'orange'}>
            {isOnline ? <><Wifi className="h-3.5 w-3.5" /> Synced Online</> : <><WifiOff className="h-3.5 w-3.5" /> Offline Cache Mode</>}
          </Badge>
        }
      />

      {/* Workload Assistant Hint (no medical/psychological claims!) */}
      <div className="dash-card flex flex-wrap items-center justify-between gap-3 bg-indigo-50/40">
        <div className="flex items-center gap-3">
          <Clock className="h-5 w-5 text-indigo-600" />
          <div className="text-sm">
            <strong className="text-slate-900">AI Workload Assistant:</strong>{' '}
            <span className="text-slate-600">Current pace looks balanced (~6 hrs/week). Suggested rhythm: 45 min study + 10 min break, spread across Tue/Thu/Sat.</span>
          </div>
        </div>
        <Badge tone="indigo">Balanced Plan</Badge>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-3 lg:col-span-4">
          {groups.map((g) => (
            <button
              key={g.id}
              type="button"
              onClick={() => { setActive(g); loadMessages(g.id); }}
              className={`dash-card w-full text-left transition ${active?.id === g.id ? 'border-2 border-indigo-600' : 'hover:border-slate-300'}`}
            >
              <div className="flex items-center justify-between">
                <Badge tone="indigo">{g.topic}</Badge>
                <span className="inline-flex items-center gap-1 text-xs text-slate-500"><Users className="h-3 w-3" /> {g.member_count}</span>
              </div>
              <h3 className="mt-2 text-sm font-bold text-slate-900">{g.name}</h3>
              <p className="mt-0.5 text-xs text-slate-500">{g.description}</p>
            </button>
          ))}
        </div>

        <div className="dash-card flex h-[430px] flex-col overflow-hidden !p-0 lg:col-span-8">
          <div className="border-b border-slate-100 px-5 py-3 font-bold text-slate-900">{active?.name || 'Study Group'}</div>
          <div className="flex-1 space-y-3 overflow-y-auto p-5">
            {messages.map((m) => (
              <div key={m.id} className="rounded-2xl bg-slate-50 px-4 py-3 text-sm">
                <div className="flex items-center gap-2">
                  <strong className="text-slate-900">{m.author_name}</strong>
                  <Badge tone={m.author_role === 'trainer' ? 'emerald' : 'sky'} className="capitalize">{m.author_role}</Badge>
                </div>
                <p className="mt-1 text-slate-700">{m.message}</p>
              </div>
            ))}
          </div>
          <form onSubmit={postMessage} className="flex gap-2 border-t border-slate-200 p-4">
            <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Share a note or question with the study group..." className="dash-input" />
            <button type="submit" className="btn-primary shrink-0"><Send className="h-4 w-4" /> Send</button>
          </form>
        </div>
      </div>
    </div>
  );
}
