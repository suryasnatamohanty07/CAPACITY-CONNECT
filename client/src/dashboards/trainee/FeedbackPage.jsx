import React, { useEffect, useState } from 'react';
import { Send } from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { Badge, LoadingState, PageHeader, StarRating } from '../../components/UIPrimitives';

export default function FeedbackPage() {
  const toast = useToast();
  const [courses, setCourses] = useState([]);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    targetType: 'course',
    course: '',
    rating: 5,
    review: '',
    suggestions: '',
  });

  const load = async () => {
    try {
      const [cRes, fRes] = await Promise.all([api.get('/courses'), api.get('/engagement/feedback')]);
      setCourses(cRes.data.courses || []);
      setHistory(fRes.data.feedback || []);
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
    setSubmitting(true);
    try {
      await api.post('/engagement/feedback', form);
      toast.success('Thank you for your feedback!');
      setForm({ targetType: 'course', course: '', rating: 5, review: '', suggestions: '' });
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingState label="Loading feedback..." />;

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <div className="lg:col-span-5">
        <PageHeader title="Share Feedback" description="Rate courses, trainers, and learning content." />
        <form onSubmit={handleSubmit} className="dash-card space-y-4">
          <div>
            <label className="dash-label">Feedback Category</label>
            <select
              value={form.targetType}
              onChange={(e) => setForm((p) => ({ ...p, targetType: e.target.value }))}
              className="dash-input"
            >
              <option value="course">Course</option>
              <option value="trainer">Trainer</option>
              <option value="resource">Learning Material</option>
              <option value="lecture">Recorded Lecture</option>
            </select>
          </div>
          <div>
            <label className="dash-label">Related Course</label>
            <select
              value={form.course}
              onChange={(e) => setForm((p) => ({ ...p, course: e.target.value }))}
              className="dash-input"
            >
              <option value="">Select a course...</option>
              {courses.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.title}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="dash-label">Star Rating</label>
            <StarRating value={form.rating} onChange={(r) => setForm((p) => ({ ...p, rating: r }))} size="lg" />
          </div>
          <div>
            <label className="dash-label">Written Review</label>
            <textarea
              required
              rows={3}
              value={form.review}
              onChange={(e) => setForm((p) => ({ ...p, review: e.target.value }))}
              placeholder="Share what worked well..."
              className="dash-input"
            />
          </div>
          <div>
            <label className="dash-label">Suggestions for Improvement</label>
            <textarea
              rows={2}
              value={form.suggestions}
              onChange={(e) => setForm((p) => ({ ...p, suggestions: e.target.value }))}
              placeholder="Optional suggestions..."
              className="dash-input"
            />
          </div>
          <button type="submit" disabled={submitting} className="btn-emerald w-full">
            <Send className="h-4 w-4" /> {submitting ? 'Submitting...' : 'Submit Feedback'}
          </button>
        </form>
      </div>

      <div className="lg:col-span-7">
        <PageHeader title="Submitted History" description="Your recent reviews and ratings." />
        <div className="space-y-3">
          {history.length === 0 ? (
            <div className="dash-card py-10 text-center text-sm text-slate-500">
              No feedback submitted yet.
            </div>
          ) : (
            history.map((fb) => (
              <div key={fb._id} className="dash-card">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Badge tone="indigo" className="capitalize">
                      {fb.targetType}
                    </Badge>
                    <span className="text-xs font-semibold text-slate-600">
                      {fb.course?.title || 'Platform'}
                    </span>
                  </div>
                  <StarRating value={fb.rating} />
                </div>
                <p className="mt-2.5 text-sm text-slate-700">{fb.review}</p>
                {fb.suggestions && (
                  <p className="mt-1.5 text-xs text-slate-500">Suggestion: {fb.suggestions}</p>
                )}
                <p className="mt-2 text-[11px] text-slate-400">
                  {new Date(fb.createdAt).toLocaleDateString()}
                </p>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
