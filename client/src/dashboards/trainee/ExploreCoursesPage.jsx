import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { BookOpen, Clock, Search, Users, CheckCircle2 } from 'lucide-react';
import api, { getErrorMessage, resolveMediaUrl } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { Avatar, Badge, EmptyState, LoadingState, PageHeader } from '../../components/UIPrimitives';

export default function ExploreCoursesPage() {
  const toast = useToast();
  const [searchParams] = useSearchParams();
  const [courses, setCourses] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [category, setCategory] = useState('All');
  const [difficulty, setDifficulty] = useState('All');
  const [sort, setSort] = useState('featured');
  const [enrollingId, setEnrollingId] = useState(null);

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/courses', {
        params: { search, category, difficulty, sort },
      });
      setCourses(data.courses || []);
      setCategories(data.categories || []);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [category, difficulty, sort]);

  const handleEnroll = async (courseId) => {
    setEnrollingId(courseId);
    try {
      const { data } = await api.post(`/courses/${courseId}/enroll`);
      toast.success(data.message);
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setEnrollingId(null);
    }
  };

  return (
    <div>
      <PageHeader
        title="Explore Courses"
        description="Discover curated capacity-building tracks and enroll to start learning."
      />

      {/* Filter Bar */}
      <div className="dash-card mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <div className="relative lg:col-span-2">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && load()}
            placeholder="Search courses by title or subject..."
            className="dash-input pl-9"
          />
        </div>
        <select value={category} onChange={(e) => setCategory(e.target.value)} className="dash-input">
          <option value="All">All Categories</option>
          {categories.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <select value={difficulty} onChange={(e) => setDifficulty(e.target.value)} className="dash-input">
          <option value="All">All Levels</option>
          <option value="Beginner">Beginner</option>
          <option value="Intermediate">Intermediate</option>
          <option value="Advanced">Advanced</option>
        </select>
        <div className="flex gap-2">
          <select value={sort} onChange={(e) => setSort(e.target.value)} className="dash-input">
            <option value="featured">Featured</option>
            <option value="title_asc">A → Z</option>
            <option value="oldest">Oldest</option>
          </select>
          <button type="button" onClick={load} className="btn-primary shrink-0">
            Go
          </button>
        </div>
      </div>

      {loading ? (
        <LoadingState label="Loading courses..." />
      ) : courses.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="No matching courses found"
          description="Try clearing your search filters to explore all available courses."
        />
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {courses.map((course) => (
            <div key={course._id} className="dash-card flex flex-col overflow-hidden !p-0 transition hover:-translate-y-0.5 hover:shadow-card">
              <div className="relative h-36 bg-gradient-to-br from-[#1d1e1b] via-[#2b3430] to-[#3aa17e] p-4 text-white">
                {course.thumbnailUrl && (
                  <img
                    src={resolveMediaUrl(course.thumbnailUrl)}
                    alt={course.title}
                    className="absolute inset-0 h-full w-full object-cover opacity-80"
                  />
                )}
                <div className="relative flex h-full flex-col justify-between">
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-[11px] font-bold backdrop-blur">
                      {course.category}
                    </span>
                    <span className="rounded-full bg-[#f58a1f] px-2.5 py-0.5 text-[11px] font-bold">
                      {course.difficulty}
                    </span>
                  </div>
                  <Link to={`/trainee/courses/${course._id}`} className="text-base font-extrabold leading-snug hover:underline">
                    {course.title}
                  </Link>
                </div>
              </div>
              <div className="flex flex-1 flex-col p-5">
                <p className="line-clamp-2 text-sm text-slate-600">{course.description}</p>
                <div className="mt-3 flex flex-wrap gap-3 text-xs font-medium text-slate-500">
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5 text-[#3aa17e]" /> {course.duration}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Users className="h-3.5 w-3.5 text-indigo-500" /> {course.enrollmentCount || 0} learners
                  </span>
                </div>
                <div className="mt-auto flex items-center justify-between border-t border-slate-100 pt-4">
                  <div className="flex items-center gap-2">
                    <Avatar name={course.trainer?.fullName} src={course.trainer?.avatarUrl} size="sm" />
                    <span className="max-w-[110px] truncate text-xs font-semibold text-slate-700">
                      {course.trainer?.fullName}
                    </span>
                  </div>
                  {course.myEnrollment ? (
                    <Link
                      to={`/trainee/courses/${course._id}`}
                      className="inline-flex items-center gap-1 rounded-xl bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" /> Enrolled
                    </Link>
                  ) : (
                    <button
                      type="button"
                      disabled={enrollingId === course._id}
                      onClick={() => handleEnroll(course._id)}
                      className="btn-primary !px-3.5 !py-1.5 text-xs"
                    >
                      {enrollingId === course._id ? 'Enrolling...' : 'Enroll Now'}
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
