import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Clock, Search, Star, Scale } from 'lucide-react';
import { supabase } from '../../services/supabaseClient';
import api, { getErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { Badge, LoadingState, Modal, PageHeader } from '../../components/UIPrimitives';

export default function MarketplacePage() {
  const { user } = useAuth();
  const toast = useToast();
  const [courses, setCourses] = useState([]);
  const [enrolledIds, setEnrolledIds] = useState(new Set());
  const [enrollingId, setEnrollingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [difficulty, setDifficulty] = useState('All');
  const [compareIds, setCompareIds] = useState([]);
  const [compareOpen, setCompareOpen] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const [{ data }, enrRes] = await Promise.all([
        supabase.from('courses').select('*').order('featured', { ascending: false }),
        user?.role === 'trainee'
          ? api.get('/courses/me/enrollments').catch(() => ({ data: { enrollments: [] } }))
          : Promise.resolve({ data: { enrollments: [] } }),
      ]);
      setCourses(data || []);
      const ids = new Set(
        (enrRes?.data?.enrollments || [])
          .map((e) => e.course?._id || e.course?.id)
          .filter(Boolean)
      );
      setEnrolledIds(ids);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [user?._id, user?.id, user?.role]);

  const cats = ['All', ...new Set(courses.map((c) => c.category))];
  const filtered = courses.filter(
    (c) =>
      (category === 'All' || c.category === category) &&
      (difficulty === 'All' || c.difficulty === difficulty) &&
      (!search || c.title.toLowerCase().includes(search.toLowerCase()) || c.description.toLowerCase().includes(search.toLowerCase()))
  );

  const toggleCompare = (id) => {
    setCompareIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : prev.length < 3 ? [...prev, id] : prev
    );
  };

  const enroll = async (course) => {
    if (enrollingId) return;
    setEnrollingId(course.id);
    try {
      const res = await api.post(`/courses/${course.id}/enroll`);
      toast.success(res.data?.message || `Enrolled in "${course.title}"!`);
      setEnrolledIds((prev) => new Set([...prev, course.id]));
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setEnrollingId(null);
    }
  };

  const comparedCourses = courses.filter((c) => compareIds.includes(c.id));

  if (loading) return <LoadingState label="Loading Training Marketplace..." />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Training Marketplace"
        description="Discover, compare, and enroll in approved capacity-building programs (backed by live Supabase `courses`)."
        actions={
          compareIds.length >= 2 && (
            <button type="button" onClick={() => setCompareOpen(true)} className="btn-primary">
              <Scale className="h-4 w-4" /> Compare ({compareIds.length})
            </button>
          )
        }
      />

      <div className="dash-card grid gap-3 sm:grid-cols-4">
        <div className="relative sm:col-span-2">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search marketplace programs..." className="dash-input pl-9" />
        </div>
        <select value={category} onChange={(e) => setCategory(e.target.value)} className="dash-input">
          {cats.map((c) => <option key={c} value={c}>{c === 'All' ? 'All Categories' : c}</option>)}
        </select>
        <select value={difficulty} onChange={(e) => setDifficulty(e.target.value)} className="dash-input">
          <option value="All">All Levels</option>
          <option value="Beginner">Beginner</option>
          <option value="Intermediate">Intermediate</option>
          <option value="Advanced">Advanced</option>
        </select>
      </div>

      <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {filtered.map((c) => {
          const picked = compareIds.includes(c.id);
          return (
            <div key={c.id} className="dash-card flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <Badge tone="indigo">{c.category}</Badge>
                  <Badge tone="orange">{c.difficulty}</Badge>
                </div>
                <h3 className="mt-3 text-base font-extrabold text-slate-900">{c.title}</h3>
                <p className="mt-1 line-clamp-2 text-xs text-slate-600">{c.description}</p>
                <div className="mt-3 flex flex-wrap gap-3 text-xs font-semibold text-slate-500">
                  <span className="inline-flex items-center gap-1"><Clock className="h-3.5 w-3.5 text-[#3aa17e]" /> {c.duration}</span>
                  <span className="inline-flex items-center gap-0.5 text-amber-600"><Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" /> {c.avg_rating || 4.7}</span>
                  <span>Cap: {c.max_capacity || 50}</span>
                </div>
              </div>
              <div className="flex gap-2 border-t border-slate-100 pt-3">
                <button type="button" onClick={() => toggleCompare(c.id)} className={`btn-secondary flex-1 !py-1.5 text-xs ${picked ? '!border-indigo-500 !bg-indigo-50 !text-indigo-700' : ''}`}>
                  {picked ? '✓ Selected' : 'Compare'}
                </button>
                {user?.role === 'trainee' && (
                  enrolledIds.has(c.id) ? (
                    <Link
                      to={`/trainee/courses/${c.id}`}
                      className="btn-secondary flex-1 !border-emerald-300 !bg-emerald-50 !py-1.5 text-xs !text-emerald-700 hover:!bg-emerald-100"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" /> Enrolled
                    </Link>
                  ) : (
                    <button
                      type="button"
                      disabled={enrollingId === c.id}
                      onClick={() => enroll(c)}
                      className="btn-emerald flex-1 !py-1.5 text-xs"
                    >
                      {enrollingId === c.id ? 'Enrolling...' : 'Enroll'}
                    </button>
                  )
                )}
              </div>
            </div>
          );
        })}
      </div>

      <Modal open={compareOpen} onClose={() => setCompareOpen(false)} title="Course Comparison" maxWidth="max-w-4xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                <th className="py-2">Attribute</th>
                {comparedCourses.map((c) => <th key={c.id} className="py-2">{c.title}</th>)}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              <tr><td className="py-2.5 font-bold">Category</td>{comparedCourses.map((c) => <td key={c.id}>{c.category}</td>)}</tr>
              <tr><td className="py-2.5 font-bold">Difficulty</td>{comparedCourses.map((c) => <td key={c.id}>{c.difficulty}</td>)}</tr>
              <tr><td className="py-2.5 font-bold">Duration</td>{comparedCourses.map((c) => <td key={c.id}>{c.duration}</td>)}</tr>
              <tr><td className="py-2.5 font-bold">Rating</td>{comparedCourses.map((c) => <td key={c.id}>★ {c.avg_rating || 4.7}</td>)}</tr>
              <tr><td className="py-2.5 font-bold">Skills</td>{comparedCourses.map((c) => <td key={c.id} className="text-xs">{(c.required_skills || []).join(', ') || 'Open'}</td>)}</tr>
            </tbody>
          </table>
        </div>
      </Modal>
    </div>
  );
}
