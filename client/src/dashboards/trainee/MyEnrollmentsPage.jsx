import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen } from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { Badge, EmptyState, LoadingState, PageHeader } from '../../components/UIPrimitives';

export default function MyEnrollmentsPage() {
  const toast = useToast();
  const [enrollments, setEnrollments] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const { data } = await api.get('/courses/my-enrollments');
        setEnrollments(data.enrollments || []);
      } catch (err) {
        toast.error(getErrorMessage(err));
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  if (loading) return <LoadingState label="Loading your enrollments..." />;

  return (
    <div>
      <PageHeader
        title="My Enrollments"
        description="Continue your active learning journeys and track course completion."
        actions={
          <Link to="/trainee/marketplace" className="btn-primary">
            Explore More Courses
          </Link>
        }
      />
      {enrollments.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="No enrolled courses yet"
          description="Browse available courses to begin your upskilling journey."
          action={
            <Link to="/trainee/marketplace" className="btn-emerald">
              Browse Catalog
            </Link>
          }
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {enrollments.map((en) => (
            <div key={en._id} className="dash-card flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <Badge tone="indigo">{en.course?.category}</Badge>
                  <Badge tone={en.status === 'completed' ? 'emerald' : 'orange'} className="capitalize">
                    {en.status}
                  </Badge>
                </div>
                <h3 className="mt-2.5 text-lg font-bold text-slate-900">{en.course?.title}</h3>
                <p className="mt-0.5 text-xs text-slate-500">
                  Trainer: {en.course?.trainer?.fullName} • Enrolled{' '}
                  {new Date(en.enrolledAt).toLocaleDateString()}
                </p>
              </div>
              <div>
                <div className="flex justify-between text-xs font-semibold">
                  <span className="text-slate-500">Completion</span>
                  <span className="text-[#2f9e73]">{en.completionPercentage}%</span>
                </div>
                <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-[#3aa17e]"
                    style={{ width: `${en.completionPercentage}%` }}
                  />
                </div>
                <Link
                  to={`/trainee/courses/${en.course?._id}`}
                  className="btn-secondary mt-4 w-full"
                >
                  Continue Learning <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
