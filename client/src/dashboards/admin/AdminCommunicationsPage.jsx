import React, { useEffect, useState } from 'react';
import { Megaphone, Trash2 } from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { Badge, LoadingState, PageHeader } from '../../components/UIPrimitives';

export default function AdminCommunicationsPage() {
  const toast = useToast();
  const [announcements, setAnnouncements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({
    title: '',
    content: '',
    category: 'general',
    targetAudience: 'all',
    priority: 'normal',
    showOnHomepage: true,
  });

  const load = async () => {
    try {
      const { data } = await api.get('/admin/announcements');
      setAnnouncements(data.announcements || []);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handlePublish = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.post('/admin/announcements', form);
      toast.success(data.message);
      setForm({
        title: '',
        content: '',
        category: 'general',
        targetAudience: 'all',
        priority: 'normal',
        showOnHomepage: true,
      });
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/admin/announcements/${id}`);
      toast.success('Announcement deleted.');
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  if (loading) return <LoadingState label="Loading announcements..." />;

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <div className="lg:col-span-5">
        <PageHeader title="Publish Announcement" description="Broadcast notices to dashboards and homepage." />
        <form onSubmit={handlePublish} className="dash-card space-y-4">
          <div>
            <label className="dash-label">Title</label>
            <input
              required
              type="text"
              value={form.title}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              className="dash-input"
            />
          </div>
          <div>
            <label className="dash-label">Message Content</label>
            <textarea
              required
              rows={4}
              value={form.content}
              onChange={(e) => setForm((f) => ({ ...f, content: e.target.value }))}
              className="dash-input"
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="dash-label">Category</label>
              <select
                value={form.category}
                onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
                className="dash-input"
              >
                <option value="general">General</option>
                <option value="important">Important</option>
                <option value="new_course">New Course</option>
                <option value="new_content">New Content</option>
                <option value="examination">Examination</option>
                <option value="schedule">Training Schedule</option>
              </select>
            </div>
            <div>
              <label className="dash-label">Target Audience</label>
              <select
                value={form.targetAudience}
                onChange={(e) => setForm((f) => ({ ...f, targetAudience: e.target.value }))}
                className="dash-input"
              >
                <option value="all">All Users</option>
                <option value="trainee">Trainees Only</option>
                <option value="trainer">Trainers Only</option>
              </select>
            </div>
          </div>
          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={form.showOnHomepage}
              onChange={(e) => setForm((f) => ({ ...f, showOnHomepage: e.target.checked }))}
              className="h-4 w-4 rounded text-indigo-600"
            />
            Display on public homepage
          </label>
          <button type="submit" className="btn-orange w-full">
            <Megaphone className="h-4 w-4" /> Publish & Notify Users
          </button>
        </form>
      </div>

      <div className="lg:col-span-7">
        <PageHeader title="Published Announcements" description="Active platform-wide announcements." />
        <div className="space-y-3">
          {announcements.map((a) => (
            <div key={a._id} className="dash-card flex items-start justify-between gap-4">
              <div>
                <div className="flex flex-wrap gap-2">
                  <Badge tone="indigo" className="capitalize">{a.category.replace('_', ' ')}</Badge>
                  <Badge tone="emerald" className="capitalize">To: {a.targetAudience}</Badge>
                  {a.showOnHomepage && <Badge tone="orange">Homepage</Badge>}
                </div>
                <h3 className="mt-2 font-bold text-slate-900">{a.title}</h3>
                <p className="mt-1 text-sm text-slate-600">{a.content}</p>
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
