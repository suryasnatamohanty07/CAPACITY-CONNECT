import React, { useEffect, useState } from 'react';
import { Copy, ExternalLink, Github, Layers, Plus } from 'lucide-react';
import { supabase } from '../../services/supabaseClient';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { Badge, LoadingState, Modal, PageHeader } from '../../components/UIPrimitives';

export default function PortfolioPage() {
  const { user } = useAuth();
  const toast = useToast();
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    title: '',
    description: '',
    techStack: '',
    githubUrl: '',
    liveUrl: '',
  });

  const profileId = user?._id || user?.id;
  const shareUrl = `${window.location.origin}/portfolio/${profileId}`;

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await supabase
        .from('projects')
        .select('*')
        .eq('trainee_id', profileId)
        .order('created_at', { ascending: false });
      setProjects(data || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (profileId) load();
  }, [profileId]);

  const handleAdd = async (e) => {
    e.preventDefault();
    const { error } = await supabase.from('projects').insert({
      trainee_id: profileId,
      title: form.title,
      description: form.description,
      tech_stack: form.techStack.split(',').map((s) => s.trim()).filter(Boolean),
      github_url: form.githubUrl,
      live_url: form.liveUrl,
      is_public: true,
    });
    if (error) {
      toast.error('Sign in with a verified Supabase Auth account to save projects to Postgres.');
      return;
    }
    toast.success('Project added to your public Skill Portfolio!');
    setModalOpen(false);
    setForm({ title: '', description: '', techStack: '', githubUrl: '', liveUrl: '' });
    load();
  };

  if (loading) return <LoadingState label="Loading skill portfolio..." />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Skill Portfolio"
        description="Showcase practical projects, GitHub links, and share your public portfolio profile."
        actions={
          <>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText(shareUrl);
                toast.success('Shareable portfolio URL copied!');
              }}
              className="btn-secondary"
            >
              <Copy className="h-4 w-4" /> Copy Share Link
            </button>
            <button type="button" onClick={() => setModalOpen(true)} className="btn-orange !py-2.5 !px-5 text-xs">
              <Plus className="h-4 w-4" /> Add Project
            </button>
          </>
        }
      />

      <div className="rounded-2xl border border-indigo-100 bg-indigo-50/50 px-4 py-3 text-xs font-medium text-indigo-900">
        Public Portfolio URL:{' '}
        <a href={shareUrl} target="_blank" rel="noreferrer" className="font-bold underline">
          {shareUrl}
        </a>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        {projects.length === 0 ? (
          <div className="dash-card col-span-full py-12 text-center text-sm text-slate-500">
            <Layers className="mx-auto mb-2 h-8 w-8 text-indigo-400" />
            No projects published yet. Click <strong>Add Project</strong> to start building your portfolio.
          </div>
        ) : (
          projects.map((p) => (
            <div key={p.id} className="dash-card space-y-3">
              <h3 className="text-base font-extrabold text-slate-900">{p.title}</h3>
              <p className="text-sm text-slate-600">{p.description}</p>
              <div className="flex flex-wrap gap-1.5">
                {(p.tech_stack || []).map((t) => <Badge key={t} tone="indigo">{t}</Badge>)}
              </div>
              <div className="flex gap-4 pt-2 text-xs font-bold">
                {p.github_url && (
                  <a href={p.github_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-slate-700 hover:text-indigo-600">
                    <Github className="h-3.5 w-3.5" /> GitHub
                  </a>
                )}
                {p.live_url && (
                  <a href={p.live_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[#2f9e73] hover:underline">
                    <ExternalLink className="h-3.5 w-3.5" /> Live Demo
                  </a>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Add Portfolio Project">
        <form onSubmit={handleAdd} className="space-y-4">
          <div>
            <label className="dash-label">Project Title</label>
            <input required value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} className="dash-input" />
          </div>
          <div>
            <label className="dash-label">Description</label>
            <textarea required rows={3} value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} className="dash-input" />
          </div>
          <div>
            <label className="dash-label">Tech Stack (comma separated)</label>
            <input value={form.techStack} onChange={(e) => setForm((f) => ({ ...f, techStack: e.target.value }))} placeholder="React, Python, Supabase" className="dash-input" />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="dash-label">GitHub URL</label>
              <input type="url" value={form.githubUrl} onChange={(e) => setForm((f) => ({ ...f, githubUrl: e.target.value }))} className="dash-input" />
            </div>
            <div>
              <label className="dash-label">Live Demo URL</label>
              <input type="url" value={form.liveUrl} onChange={(e) => setForm((f) => ({ ...f, liveUrl: e.target.value }))} className="dash-input" />
            </div>
          </div>
          <button type="submit" className="btn-emerald w-full">Save Project</button>
        </form>
      </Modal>
    </div>
  );
}
