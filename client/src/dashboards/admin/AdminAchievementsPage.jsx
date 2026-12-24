import React, { useEffect, useState } from 'react';
import { Trash2, Trophy } from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { Badge, LoadingState, PageHeader } from '../../components/UIPrimitives';

export default function AdminAchievementsPage() {
  const toast = useToast();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({
    title: '',
    traineeName: '',
    description: '',
    metricLabel: '',
    courseTitle: '',
    category: 'top_performer',
  });

  const load = async () => {
    try {
      const { data } = await api.get('/admin/achievements');
      setItems(data.achievements || []);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await api.post('/admin/achievements', form);
      toast.success('Achievement published to homepage!');
      setForm({ title: '', traineeName: '', description: '', metricLabel: '', courseTitle: '', category: 'top_performer' });
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/admin/achievements/${id}`);
      toast.success('Removed.');
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  if (loading) return <LoadingState label="Loading achievements..." />;

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <div className="lg:col-span-5">
        <PageHeader title="Publish Achievement" description="Spotlight top performers and milestones on the homepage." />
        <form onSubmit={handleSubmit} className="dash-card space-y-4">
          <div>
            <label className="dash-label">Achievement Title</label>
            <input required type="text" value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} className="dash-input" />
          </div>
          <div>
            <label className="dash-label">Trainee Name</label>
            <input required type="text" value={form.traineeName} onChange={(e) => setForm((f) => ({ ...f, traineeName: e.target.value }))} className="dash-input" />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="dash-label">Highlight Metric</label>
              <input type="text" placeholder="e.g. 95% Score" value={form.metricLabel} onChange={(e) => setForm((f) => ({ ...f, metricLabel: e.target.value }))} className="dash-input" />
            </div>
            <div>
              <label className="dash-label">Category</label>
              <select value={form.category} onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))} className="dash-input">
                <option value="top_performer">Top Performer</option>
                <option value="certification_milestone">Certification Milestone</option>
                <option value="training_excellence">Training Excellence</option>
                <option value="success_story">Success Story</option>
              </select>
            </div>
          </div>
          <div>
            <label className="dash-label">Description</label>
            <textarea required rows={3} value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} className="dash-input" />
          </div>
          <button type="submit" className="btn-emerald w-full">
            <Trophy className="h-4 w-4" /> Publish Achievement
          </button>
        </form>
      </div>

      <div className="lg:col-span-7">
        <PageHeader title="Homepage Achievements" description="Published learner success stories." />
        <div className="space-y-3">
          {items.map((a) => (
            <div key={a._id} className="dash-card flex items-start justify-between gap-4">
              <div>
                <Badge tone="orange">{a.metricLabel || a.category.replace('_', ' ')}</Badge>
                <h3 className="mt-2 font-bold text-slate-900">{a.title}</h3>
                <p className="mt-1 text-sm text-slate-600">{a.description}</p>
                <p className="mt-2 text-xs font-bold text-[#2f9e73]">— {a.traineeName}</p>
              </div>
              <button type="button" onClick={() => handleDelete(a._id)} className="text-rose-500 hover:text-rose-700">
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
