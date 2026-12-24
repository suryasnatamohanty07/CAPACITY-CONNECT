import React, { useEffect, useState } from 'react';
import { Bell, CheckCheck, Check } from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { Badge, EmptyState, LoadingState, PageHeader } from '../../components/UIPrimitives';

export default function NotificationsPage() {
  const toast = useToast();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');

  const load = async () => {
    try {
      const { data } = await api.get('/profile/notifications');
      setNotifications(data.notifications || []);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const markRead = async (id) => {
    try {
      await api.put(`/profile/notifications/${id}/read`);
      setNotifications((prev) => prev.map((n) => (n._id === id ? { ...n, isRead: true } : n)));
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const markAllRead = async () => {
    try {
      await api.put('/profile/notifications/read-all');
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      toast.success('All notifications marked as read.');
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const shown = filter === 'unread' ? notifications.filter((n) => !n.isRead) : notifications;

  if (loading) return <LoadingState label="Loading notifications..." />;

  return (
    <div>
      <PageHeader
        title="Notifications"
        description="Stay updated on courses, assessment deadlines, results, certificates, and announcements."
        actions={
          <>
            <select
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              className="dash-input !w-auto"
            >
              <option value="all">All Notifications</option>
              <option value="unread">Unread Only</option>
            </select>
            <button type="button" onClick={markAllRead} className="btn-secondary">
              <CheckCheck className="h-4 w-4" /> Mark All Read
            </button>
          </>
        }
      />

      {shown.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="No notifications to show"
          description="You are completely caught up on all updates and alerts."
        />
      ) : (
        <div className="space-y-3">
          {shown.map((n) => (
            <div
              key={n._id}
              className={`dash-card flex items-start justify-between gap-4 transition ${
                n.isRead ? '' : 'border-l-4 border-l-indigo-600 bg-indigo-50/20'
              }`}
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone={n.isRead ? 'slate' : 'indigo'} className="capitalize">
                    {n.category}
                  </Badge>
                  <span className="text-xs text-slate-400">
                    {new Date(n.createdAt).toLocaleString()}
                  </span>
                </div>
                <h3 className="mt-1.5 text-sm font-bold text-slate-900">{n.title}</h3>
                <p className="mt-0.5 text-sm text-slate-600">{n.message}</p>
              </div>
              {!n.isRead && (
                <button
                  type="button"
                  onClick={() => markRead(n._id)}
                  className="btn-secondary !px-3 !py-1.5 text-xs shrink-0"
                >
                  <Check className="h-3.5 w-3.5" /> Read
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
