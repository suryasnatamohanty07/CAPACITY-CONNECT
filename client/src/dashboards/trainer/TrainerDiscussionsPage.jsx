import React, { useEffect, useState } from 'react';
import { MessageSquare, Send } from 'lucide-react';
import { supabase } from '../../services/supabaseClient';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { Badge, LoadingState, PageHeader } from '../../components/UIPrimitives';

export default function TrainerDiscussionsPage() {
  const { user } = useAuth();
  const toast = useToast();
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await supabase
        .from('discussions')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(40);
      setMessages(data || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handlePost = async (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    const { error } = await supabase.from('discussions').insert({
      author_id: user?._id || user?.id,
      author_name: user?.fullName || 'Trainer',
      author_role: user?.role || 'trainer',
      message: text.trim(),
    });
    if (error) {
      toast.error('Sign in with a verified Supabase Auth account to post messages.');
      return;
    }
    setText('');
    toast.success('Message posted!');
    load();
  };

  if (loading) return <LoadingState label="Loading discussions..." />;

  return (
    <div className="space-y-5">
      <PageHeader title="Trainer-Trainee Discussions" description="Course announcements, Q&A threads, and cohort messages stored in Supabase." />

      <form onSubmit={handlePost} className="dash-card flex gap-2">
        <input
          type="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Post an announcement or reply to your cohort..."
          className="dash-input"
        />
        <button type="submit" className="btn-primary shrink-0"><Send className="h-4 w-4" /> Post</button>
      </form>

      <div className="space-y-3">
        {messages.map((m) => (
          <div key={m.id} className="dash-card">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <MessageSquare className="h-4 w-4 text-indigo-600" />
                <span className="font-bold text-slate-900">{m.author_name}</span>
                <Badge tone={m.author_role === 'trainer' ? 'emerald' : 'sky'} className="capitalize">{m.author_role}</Badge>
              </div>
              <span className="text-xs text-slate-400">{new Date(m.created_at).toLocaleString()}</span>
            </div>
            <p className="mt-2 text-sm text-slate-700">{m.message}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
