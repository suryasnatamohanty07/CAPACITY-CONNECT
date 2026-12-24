import React, { useEffect, useState } from 'react';
import { MessageSquare } from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { Badge, EmptyState, LoadingState, PageHeader, StarRating } from '../../components/UIPrimitives';

export default function TrainerFeedbackPage() {
  const toast = useToast();
  const [feedback, setFeedback] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const { data } = await api.get('/engagement/feedback');
        setFeedback(data.feedback || []);
      } catch (err) {
        toast.error(getErrorMessage(err));
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  if (loading) return <LoadingState label="Loading feedback..." />;

  return (
    <div>
      <PageHeader title="Learner Feedback" description="Ratings and suggestions submitted for your courses." />
      {feedback.length === 0 ? (
        <EmptyState icon={MessageSquare} title="No feedback yet" description="Reviews from trainees will appear here." />
      ) : (
        <div className="space-y-4">
          {feedback.map((fb) => (
            <div key={fb._id} className="dash-card">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-slate-900">{fb.submittedBy?.fullName}</span>
                  <Badge tone="indigo" className="capitalize">{fb.targetType}</Badge>
                </div>
                <StarRating value={fb.rating} />
              </div>
              <p className="mt-2 text-sm text-slate-700">{fb.review}</p>
              {fb.suggestions && <p className="mt-1 text-xs text-slate-500">Suggestion: {fb.suggestions}</p>}
              <p className="mt-2 text-[11px] text-slate-400">
                {fb.course?.title} • {new Date(fb.createdAt).toLocaleDateString()}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
