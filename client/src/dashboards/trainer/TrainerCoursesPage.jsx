import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, Edit3, Plus, Radio, Trash2, Users, Video } from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { Badge, EmptyState, LoadingState, Modal, PageHeader } from '../../components/UIPrimitives';

const EMPTY_COURSE = {
  title: '',
  description: '',
  category: '',
  subject: '',
  difficulty: 'Beginner',
  duration: '4 Weeks',
  learningObjectives: '',
  requiredSkills: '',
  minPassPercentage: 60,
  status: 'published',
};

export default function TrainerCoursesPage({ openCreate = false }) {
  const toast = useToast();
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(openCreate);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_COURSE);
  const [thumbnailFile, setThumbnailFile] = useState(null);
  const [saving, setSaving] = useState(false);

  // Module Live & Recorded Video modal state
  const [videoCourse, setVideoCourse] = useState(null);
  const [activeModIdx, setActiveModIdx] = useState(0);
  const [modForm, setModForm] = useState({
    liveStatus: 'upcoming',
    liveUrl: '',
    liveScheduledAt: '',
    recordedUrl: '',
    recordingDuration: '',
    previousVideos: [],
  });
  const [newPrevTitle, setNewPrevTitle] = useState('');
  const [newPrevUrl, setNewPrevUrl] = useState('');
  const [newPrevDuration, setNewPrevDuration] = useState('');
  const [savingMod, setSavingMod] = useState(false);

  const openVideoManager = (course, idx = 0) => {
    const mod = (course.modules || [])[idx];
    setVideoCourse(course);
    setActiveModIdx(idx);
    setModForm({
      liveStatus: mod?.liveStatus || 'upcoming',
      liveUrl: mod?.liveUrl || '',
      liveScheduledAt: mod?.liveScheduledAt ? String(mod.liveScheduledAt).slice(0, 16) : '',
      recordedUrl: mod?.recordedUrl || '',
      recordingDuration: mod?.recordingDuration || '',
      previousVideos: Array.isArray(mod?.previousVideos) ? mod.previousVideos : [],
    });
    setNewPrevTitle('');
    setNewPrevUrl('');
    setNewPrevDuration('');
  };

  const addPreviousVideo = () => {
    if (!newPrevTitle.trim() || !newPrevUrl.trim()) return;
    setModForm((f) => ({
      ...f,
      previousVideos: [
        ...(f.previousVideos || []),
        {
          id: `pv-${Date.now()}`,
          title: newPrevTitle.trim(),
          url: newPrevUrl.trim(),
          duration: newPrevDuration.trim() || '15:00',
          taughtAt: new Date().toISOString().slice(0, 10),
        },
      ],
    }));
    setNewPrevTitle('');
    setNewPrevUrl('');
    setNewPrevDuration('');
  };

  const handleSaveModuleVideo = async (e) => {
    e.preventDefault();
    const mod = (videoCourse?.modules || [])[activeModIdx];
    if (!videoCourse || !mod) return;
    setSavingMod(true);
    try {
      const modId = mod._id || mod.id;
      const { data } = await api.put(`/courses/${videoCourse._id}/modules/${modId}/video`, {
        liveStatus: modForm.liveStatus,
        liveUrl: modForm.liveUrl,
        liveScheduledAt: modForm.liveScheduledAt ? new Date(modForm.liveScheduledAt).toISOString() : null,
        recordedUrl: modForm.recordedUrl,
        recordingDuration: modForm.recordingDuration,
        previousVideos: modForm.previousVideos || [],
      });
      toast.success(data.message || 'Live session replay & previous videos updated!');
      setVideoCourse(null);
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSavingMod(false);
    }
  };

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/courses', { params: { mine: 'true' } });
      setCourses(data.courses || []);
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
    if (openCreate) {
      setEditingId(null);
      setForm(EMPTY_COURSE);
      setModalOpen(true);
    }
  }, [openCreate]);

  const startEdit = (course) => {
    setEditingId(course._id);
    setForm({
      title: course.title || '',
      description: course.description || '',
      category: course.category || '',
      subject: course.subject || '',
      difficulty: course.difficulty || 'Beginner',
      duration: course.duration || '4 Weeks',
      learningObjectives: (course.learningObjectives || []).join(', '),
      requiredSkills: (course.requiredSkills || []).join(', '),
      minPassPercentage: course.minPassPercentage ?? 60,
      status: course.status || 'published',
    });
    setThumbnailFile(null);
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => {
        if (k === 'learningObjectives' || k === 'requiredSkills') {
          fd.append(
            k,
            JSON.stringify(
              String(v)
                .split(',')
                .map((x) => x.trim())
                .filter(Boolean)
            )
          );
        } else {
          fd.append(k, String(v));
        }
      });
      if (thumbnailFile) fd.append('thumbnail', thumbnailFile);

      if (editingId) {
        await api.put(`/courses/${editingId}`, fd, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        toast.success('Course updated!');
      } else {
        await api.post('/courses', fd, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        toast.success('Course created!');
      }
      setModalOpen(false);
      setThumbnailFile(null);
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      const { data } = await api.delete(`/courses/${id}`);
      toast.success(data.message);
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <div>
      <PageHeader
        title="Course Management"
        description="Create, edit, publish, or archive your training programs."
        actions={
          <button
            type="button"
            onClick={() => {
              setEditingId(null);
              setForm(EMPTY_COURSE);
              setModalOpen(true);
            }}
            className="btn-orange !py-2.5 !px-5 text-xs"
          >
            <Plus className="h-4 w-4" /> Create Course
          </button>
        }
      />

      {loading ? (
        <LoadingState label="Loading your courses..." />
      ) : courses.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="You haven't created any courses yet"
          description="Click Create Course to publish your first training module."
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {courses.map((c) => (
            <div key={c._id} className="dash-card flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-center justify-between">
                  <Badge tone="indigo">{c.category}</Badge>
                  <Badge tone={c.status === 'published' ? 'emerald' : 'slate'} className="capitalize">
                    {c.status}
                  </Badge>
                </div>
                <h3 className="mt-3 text-base font-bold text-slate-900">{c.title}</h3>
                <p className="mt-1 line-clamp-2 text-sm text-slate-500">{c.description}</p>
                <div className="mt-3 flex flex-wrap gap-3 text-xs text-slate-600">
                  <span>{c.difficulty}</span>
                  <span>• {c.duration}</span>
                  <span className="inline-flex items-center gap-1">
                    <Users className="h-3.5 w-3.5 text-[#3aa17e]" /> {c.enrollmentCount || 0} enrolled
                  </span>
                </div>
              </div>
              <div className="flex flex-wrap gap-2 border-t border-slate-100 pt-3">
                {(c.modules || []).length > 0 && (
                  <button
                    type="button"
                    onClick={() => openVideoManager(c, 0)}
                    className="btn-emerald flex-1 !py-1.5 text-xs"
                  >
                    <Radio className="h-3.5 w-3.5" /> Live & Video
                  </button>
                )}
                <button type="button" onClick={() => startEdit(c)} className="btn-secondary !py-1.5 !px-3 text-xs">
                  <Edit3 className="h-3.5 w-3.5" /> Edit
                </button>
                <button type="button" onClick={() => handleDelete(c._id)} className="btn-secondary !py-1.5 !px-3 text-xs text-rose-600 hover:bg-rose-50">
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Edit Course' : 'Create New Course'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="dash-label">Course Title</label>
            <input
              required
              type="text"
              value={form.title}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              className="dash-input"
            />
          </div>
          <div>
            <label className="dash-label">Description</label>
            <textarea
              required
              rows={3}
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              className="dash-input"
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="dash-label">Category</label>
              <input
                required
                type="text"
                value={form.category}
                onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
                placeholder="e.g. AI / Cloud"
                className="dash-input"
              />
            </div>
            <div>
              <label className="dash-label">Difficulty</label>
              <select
                value={form.difficulty}
                onChange={(e) => setForm((f) => ({ ...f, difficulty: e.target.value }))}
                className="dash-input"
              >
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
              </select>
            </div>
            <div>
              <label className="dash-label">Duration</label>
              <input
                type="text"
                value={form.duration}
                onChange={(e) => setForm((f) => ({ ...f, duration: e.target.value }))}
                placeholder="e.g. 6 Weeks"
                className="dash-input"
              />
            </div>
          </div>
          <div>
            <label className="dash-label">Learning Objectives (comma separated)</label>
            <input
              type="text"
              value={form.learningObjectives}
              onChange={(e) => setForm((f) => ({ ...f, learningObjectives: e.target.value }))}
              className="dash-input"
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="dash-label">Required Skills (comma separated)</label>
              <input
                type="text"
                value={form.requiredSkills}
                onChange={(e) => setForm((f) => ({ ...f, requiredSkills: e.target.value }))}
                className="dash-input"
              />
            </div>
            <div>
              <label className="dash-label">Status</label>
              <select
                value={form.status}
                onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))}
                className="dash-input"
              >
                <option value="published">Published</option>
                <option value="draft">Draft</option>
                <option value="archived">Archived</option>
              </select>
            </div>
          </div>
          <div>
            <label className="dash-label">Thumbnail Image (optional)</label>
            <input
              type="file"
              accept="image/*"
              onChange={(e) => setThumbnailFile(e.target.files?.[0] || null)}
              className="dash-input"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="btn-emerald">
              {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Create Course'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Trainer Module Live & Recorded Video Modal */}
      <Modal
        open={Boolean(videoCourse)}
        onClose={() => setVideoCourse(null)}
        title={`Live & Recorded Videos — ${videoCourse?.title || ''}`}
      >
        {videoCourse && (
          <form onSubmit={handleSaveModuleVideo} className="space-y-4">
            <div>
              <label className="dash-label">Select Course Module</label>
              <select
                value={activeModIdx}
                onChange={(e) => openVideoManager(videoCourse, Number(e.target.value))}
                className="dash-input"
              >
                {(videoCourse.modules || []).map((m, i) => (
                  <option key={m._id || m.id || i} value={i}>
                    {i + 1}. {m.title} ({m.liveStatus || 'upcoming'})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="dash-label">Live Session Status</label>
                <select
                  value={modForm.liveStatus}
                  onChange={(e) => setModForm((f) => ({ ...f, liveStatus: e.target.value }))}
                  className="dash-input"
                >
                  <option value="live">LIVE NOW (Notifies trainees)</option>
                  <option value="upcoming">Upcoming Live</option>
                  <option value="ended">Live Ended (Replay Ready)</option>
                </select>
              </div>
              <div>
                <label className="dash-label">Scheduled Date & Time</label>
                <input
                  type="datetime-local"
                  value={modForm.liveScheduledAt}
                  onChange={(e) => setModForm((f) => ({ ...f, liveScheduledAt: e.target.value }))}
                  className="dash-input"
                />
              </div>
            </div>

            <div>
              <label className="dash-label">1. Live Video Room URL (Jitsi / Meet / Zoom)</label>
              <input
                type="url"
                value={modForm.liveUrl}
                onChange={(e) => setModForm((f) => ({ ...f, liveUrl: e.target.value }))}
                placeholder="https://meet.jit.si/CapacityConnect-..."
                className="dash-input"
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <label className="dash-label">2. Recording of This Live Video (Replay URL)</label>
                <input
                  type="url"
                  value={modForm.recordedUrl}
                  onChange={(e) => setModForm((f) => ({ ...f, recordedUrl: e.target.value }))}
                  placeholder="https://www.youtube.com/watch?v=..."
                  className="dash-input"
                />
              </div>
              <div>
                <label className="dash-label">Duration</label>
                <input
                  type="text"
                  value={modForm.recordingDuration}
                  onChange={(e) => setModForm((f) => ({ ...f, recordingDuration: e.target.value }))}
                  placeholder="19:13"
                  className="dash-input"
                />
              </div>
            </div>

            {/* 3. Previous Videos Taught */}
            <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3">
              <p className="text-xs font-bold text-slate-800">
                3. Previous Videos Taught ({(modForm.previousVideos || []).length})
              </p>
              {(modForm.previousVideos || []).map((pv, i) => (
                <div key={pv.id || i} className="flex items-center justify-between gap-2 rounded-lg bg-white px-3 py-1.5 text-xs">
                  <span className="truncate font-medium text-slate-700">
                    {pv.title} <span className="text-slate-400">({pv.duration || '15:00'})</span>
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setModForm((f) => ({
                        ...f,
                        previousVideos: f.previousVideos.filter((_, idx) => idx !== i),
                      }))
                    }
                    className="text-rose-600 hover:underline"
                  >
                    Remove
                  </button>
                </div>
              ))}
              <div className="grid gap-2 pt-1 sm:grid-cols-12">
                <input
                  type="text"
                  value={newPrevTitle}
                  onChange={(e) => setNewPrevTitle(e.target.value)}
                  placeholder="Previous class title..."
                  className="dash-input !py-1.5 text-xs sm:col-span-5"
                />
                <input
                  type="url"
                  value={newPrevUrl}
                  onChange={(e) => setNewPrevUrl(e.target.value)}
                  placeholder="YouTube/MP4 URL..."
                  className="dash-input !py-1.5 text-xs sm:col-span-4"
                />
                <input
                  type="text"
                  value={newPrevDuration}
                  onChange={(e) => setNewPrevDuration(e.target.value)}
                  placeholder="14:20"
                  className="dash-input !py-1.5 text-xs sm:col-span-2"
                />
                <button
                  type="button"
                  onClick={addPreviousVideo}
                  className="btn-primary !px-2 !py-1.5 text-xs sm:col-span-1"
                >
                  +
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
              {(videoCourse.modules || [])[activeModIdx] && (
                <Link
                  to={`/trainer/courses/${videoCourse._id}/live/${(videoCourse.modules || [])[activeModIdx]._id || (videoCourse.modules || [])[activeModIdx].id}`}
                  onClick={() => setVideoCourse(null)}
                  className="btn-secondary !py-2 text-xs"
                >
                  <Video className="h-3.5 w-3.5 text-rose-600" /> Host Live Room
                </Link>
              )}
              <div className="ml-auto flex gap-2">
                <button type="button" onClick={() => setVideoCourse(null)} className="btn-secondary">
                  Cancel
                </button>
                <button type="submit" disabled={savingMod} className="btn-emerald">
                  {savingMod ? 'Saving...' : 'Save & Notify Trainees'}
                </button>
              </div>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
