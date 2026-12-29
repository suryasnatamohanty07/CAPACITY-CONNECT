import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import { Calendar, Plus, QrCode, Video } from 'lucide-react';
import { supabase } from '../../services/supabaseClient';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { Badge, LoadingState, Modal, PageHeader } from '../../components/UIPrimitives';

export default function TrainerSessionsPage() {
  const { user } = useAuth();
  const toast = useToast();
  const [sessions, setSessions] = useState([]);
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [qrSession, setQrSession] = useState(null);
  const [createOpen, setCreateOpen] = useState(false);

  const [form, setForm] = useState({
    title: '',
    courseId: '',
    sessionDate: new Date().toISOString().slice(0, 10),
    startTime: '10:00',
    endTime: '11:30',
    meetingLink: 'https://meet.google.com/new',
    roomName: 'Virtual Studio A',
  });

  const load = async () => {
    setLoading(true);
    try {
      const [{ data: sData }, { data: cData }] = await Promise.all([
        supabase.from('training_sessions').select('*').order('session_date', { ascending: true }),
        supabase.from('courses').select('id, title, modules'),
      ]);
      setSessions(sData || []);
      setCourses(cData || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    const { error } = await supabase.from('training_sessions').insert({
      title: form.title,
      course_id: form.courseId,
      trainer_id: user?._id || user?.id,
      session_date: form.sessionDate,
      start_time: form.startTime,
      end_time: form.endTime,
      meeting_link: form.meetingLink,
      room_name: form.roomName,
      status: 'scheduled',
    });
    if (error) {
      toast.error('Sign in with a verified Supabase Auth account to schedule new sessions.');
      return;
    }
    toast.success('Training session scheduled!');
    setCreateOpen(false);
    load();
  };

  if (loading) return <LoadingState label="Loading training sessions..." />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Training Sessions & QR Attendance"
        description="Manage live schedules, meeting links, and generate QR codes for fast session attendance."
        actions={
          <button type="button" onClick={() => setCreateOpen(true)} className="btn-orange !py-2.5 !px-5 text-xs">
            <Plus className="h-4 w-4" /> Schedule Session
          </button>
        }
      />

      <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {sessions.map((s) => (
          <div key={s.id} className="dash-card flex flex-col justify-between gap-4">
            <div>
              <div className="flex items-center justify-between">
                <Badge tone={s.status === 'completed' ? 'emerald' : 'indigo'} className="capitalize">{s.status}</Badge>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500">
                  <Calendar className="h-3.5 w-3.5" /> {s.session_date}
                </span>
              </div>
              <h3 className="mt-3 text-base font-bold text-slate-900">{s.title}</h3>
              <p className="mt-1 text-xs text-slate-500">{s.description}</p>
              <p className="mt-2 text-xs font-semibold text-[#2f9e73]">
                {s.start_time} – {s.end_time} • {s.room_name}
              </p>
            </div>
            <div className="flex gap-2 border-t border-slate-100 pt-3">
              {(() => {
                const course = courses.find((c) => c.id === s.course_id);
                const mods = Array.isArray(course?.modules) ? course.modules : [];
                const liveMod = mods.find((m) => m.liveStatus === 'live') || mods[0];
                const modId = liveMod?._id || liveMod?.id;
                if (course && modId) {
                  const base = user?.role === 'admin' ? '/admin' : '/trainer';
                  return (
                    <Link
                      to={`${base}/courses/${course.id}/live/${modId}`}
                      className="btn-secondary flex-1 !py-1.5 text-xs"
                    >
                      <Video className="h-3.5 w-3.5 text-rose-600" /> Host Studio
                    </Link>
                  );
                }
                return s.meeting_link ? (
                  <a href={s.meeting_link} target="_blank" rel="noreferrer" className="btn-secondary flex-1 !py-1.5 text-xs">
                    <Video className="h-3.5 w-3.5" /> Join
                  </a>
                ) : null;
              })()}
              <button type="button" onClick={() => setQrSession(s)} className="btn-primary flex-1 !py-1.5 text-xs">
                <QrCode className="h-3.5 w-3.5" /> Attendance QR
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* QR Attendance Modal */}
      <Modal open={Boolean(qrSession)} onClose={() => setQrSession(null)} title="QR Code Attendance Check-In">
        {qrSession && (
          <div className="space-y-4 text-center">
            <p className="text-sm font-bold text-slate-900">{qrSession.title}</p>
            <p className="text-xs text-slate-500">{qrSession.session_date} • {qrSession.start_time} – {qrSession.end_time}</p>
            <div className="inline-block rounded-2xl border-2 border-slate-200 bg-white p-4">
              <QRCodeSVG
                value={`${window.location.origin}/trainee?attendance=${qrSession.qr_code_token}`}
                size={180}
              />
            </div>
            <p className="text-xs text-slate-500">
              Session Token: <code className="font-mono font-bold text-indigo-700">{qrSession.qr_code_token}</code>
            </p>
          </div>
        )}
      </Modal>

      {/* Schedule Modal */}
      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Schedule Training Session">
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="dash-label">Session Title</label>
            <input required value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} className="dash-input" />
          </div>
          <div>
            <label className="dash-label">Course</label>
            <select required value={form.courseId} onChange={(e) => setForm((f) => ({ ...f, courseId: e.target.value }))} className="dash-input">
              <option value="">Select course...</option>
              {courses.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
            </select>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <div><label className="dash-label">Date</label><input type="date" value={form.sessionDate} onChange={(e) => setForm((f) => ({ ...f, sessionDate: e.target.value }))} className="dash-input" /></div>
            <div><label className="dash-label">Start</label><input type="time" value={form.startTime} onChange={(e) => setForm((f) => ({ ...f, startTime: e.target.value }))} className="dash-input" /></div>
            <div><label className="dash-label">End</label><input type="time" value={form.endTime} onChange={(e) => setForm((f) => ({ ...f, endTime: e.target.value }))} className="dash-input" /></div>
          </div>
          <div><label className="dash-label">Meeting Link</label><input type="url" value={form.meetingLink} onChange={(e) => setForm((f) => ({ ...f, meetingLink: e.target.value }))} className="dash-input" /></div>
          <button type="submit" className="btn-emerald w-full">Save Session</button>
        </form>
      </Modal>
    </div>
  );
}
