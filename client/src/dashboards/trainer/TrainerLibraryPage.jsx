import React, { useEffect, useState } from 'react';
import { FileText, Plus, Trash2, Video } from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { Badge, EmptyState, LoadingState, Modal, PageHeader } from '../../components/UIPrimitives';

export default function TrainerLibraryPage({ defaultOpenUpload = false }) {
  const toast = useToast();
  const [resources, setResources] = useState([]);
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(defaultOpenUpload);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    title: '',
    description: '',
    subject: '',
    course: '',
    contentType: 'pdf',
    externalUrl: '',
  });
  const [file, setFile] = useState(null);

  const load = async () => {
    setLoading(true);
    try {
      const [rRes, cRes] = await Promise.all([
        api.get('/resources', { params: { mine: 'true' } }),
        api.get('/courses', { params: { mine: 'true' } }),
      ]);
      setResources(rRes.data.resources || []);
      setCourses(cRes.data.courses || []);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  useEffect(() => {
    if (defaultOpenUpload) setModalOpen(true);
  }, [defaultOpenUpload]);

  const handleUpload = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => fd.append(k, String(v)));
      if (file) fd.append('file', file);
      await api.post('/resources', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      toast.success('Training content uploaded & enrolled trainees notified!');
      setModalOpen(false);
      setForm({ title: '', description: '', subject: '', course: '', contentType: 'pdf', externalUrl: '' });
      setFile(null);
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/resources/${id}`);
      toast.success('Resource removed.');
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <div>
      <PageHeader
        title="Training Library"
        description="Upload recorded lectures, PDFs, PPT decks, Word docs, and reference links."
        actions={
          <button type="button" onClick={() => setModalOpen(true)} className="btn-orange !py-2.5 !px-5 text-xs">
            <Plus className="h-4 w-4" /> Upload Content
          </button>
        }
      />

      {loading ? (
        <LoadingState label="Loading your library..." />
      ) : resources.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="No uploaded materials yet"
          description="Share lectures, PDF notes, or slide decks with enrolled learners."
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {resources.map((r) => (
            <div key={r._id} className="dash-card flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-center justify-between">
                  <Badge tone="sky" className="uppercase">{r.contentType.replace('_', ' ')}</Badge>
                  {r.contentType === 'video' ? <Video className="h-4 w-4 text-indigo-600" /> : <FileText className="h-4 w-4 text-slate-400" />}
                </div>
                <h3 className="mt-3 text-base font-bold text-slate-900">{r.title}</h3>
                <p className="mt-1 line-clamp-2 text-xs text-slate-500">{r.description}</p>
                <p className="mt-2 text-xs font-semibold text-[#2f9e73]">{r.course?.title}</p>
              </div>
              <div className="flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500">
                <span>{r.viewsCount} views • {r.downloadsCount} downloads</span>
                <button type="button" onClick={() => handleDelete(r._id)} className="text-rose-500 hover:text-rose-700">
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Upload Training Material">
        <form onSubmit={handleUpload} className="space-y-4">
          <div>
            <label className="dash-label">Content Title</label>
            <input
              required
              type="text"
              value={form.title}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              className="dash-input"
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="dash-label">Related Course</label>
              <select
                required
                value={form.course}
                onChange={(e) => {
                  const chosen = courses.find((c) => c._id === e.target.value);
                  setForm((f) => ({ ...f, course: e.target.value, subject: f.subject || chosen?.subject || '' }));
                }}
                className="dash-input"
              >
                <option value="">Select course...</option>
                {courses.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.title}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="dash-label">Subject</label>
              <input
                required
                type="text"
                value={form.subject}
                onChange={(e) => setForm((f) => ({ ...f, subject: e.target.value }))}
                className="dash-input"
              />
            </div>
          </div>
          <div>
            <label className="dash-label">Content Type</label>
            <select
              value={form.contentType}
              onChange={(e) => setForm((f) => ({ ...f, contentType: e.target.value }))}
              className="dash-input"
            >
              <option value="pdf">PDF Document</option>
              <option value="video">Recorded Video Lecture</option>
              <option value="ppt">PowerPoint Presentation</option>
              <option value="doc">Word Document</option>
              <option value="study_material">Study Material</option>
              <option value="reference">Reference Link</option>
            </select>
          </div>
          <div>
            <label className="dash-label">Description</label>
            <textarea
              rows={2}
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              className="dash-input"
            />
          </div>
          <div>
            <label className="dash-label">Upload File (PDF, PPT, DOC, MP4 — stored on Cloudinary or local dev fallback)</label>
            <input type="file" onChange={(e) => setFile(e.target.files?.[0] || null)} className="dash-input" />
          </div>
          <div>
            <label className="dash-label">Or External Video/Resource URL</label>
            <input
              type="url"
              value={form.externalUrl}
              onChange={(e) => setForm((f) => ({ ...f, externalUrl: e.target.value }))}
              placeholder="https://..."
              className="dash-input"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="btn-emerald">
              {saving ? 'Uploading...' : 'Publish Material'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
