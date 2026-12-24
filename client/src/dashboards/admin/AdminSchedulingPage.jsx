import React, { useEffect, useState } from 'react';
import { AlertTriangle, Building2, Calendar, CheckCircle2 } from 'lucide-react';
import { supabase } from '../../services/supabaseClient';
import { Badge, LoadingState, PageHeader } from '../../components/UIPrimitives';

export default function AdminSchedulingPage() {
  const [sessions, setSessions] = useState([]);
  const [resources, setResources] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const [{ data: sData }, { data: rData }] = await Promise.all([
          supabase.from('training_sessions').select('*').order('session_date', { ascending: true }),
          supabase.from('resources').select('*').order('name', { ascending: true }),
        ]);
        setSessions(sData || []);
        setResources(rData || []);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  if (loading) return <LoadingState label="Checking schedules & rooms..." />;

  // Simple conflict detector across same date + room + overlapping time
  const conflicts = [];
  for (let i = 0; i < sessions.length; i++) {
    for (let j = i + 1; j < sessions.length; j++) {
      const a = sessions[i];
      const b = sessions[j];
      if (a.session_date === b.session_date && a.room_name === b.room_name && a.start_time < b.end_time && b.start_time < a.end_time) {
        conflicts.push(`${a.title} overlaps with ${b.title} in ${a.room_name}`);
      }
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Smart Scheduling & Resource Management"
        description="Automatic conflict detection across trainer sessions, training rooms, labs, and virtual studios."
      />

      <div className={`flex items-center gap-2.5 rounded-2xl border px-4 py-3 text-sm font-semibold ${conflicts.length ? 'border-rose-200 bg-rose-50 text-rose-800' : 'border-emerald-200 bg-emerald-50 text-emerald-800'}`}>
        {conflicts.length ? <AlertTriangle className="h-5 w-5" /> : <CheckCircle2 className="h-5 w-5" />}
        <span>{conflicts.length ? `${conflicts.length} scheduling conflict(s) detected: ${conflicts.join('; ')}` : 'Zero scheduling conflicts detected across all upcoming sessions.'}</span>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="dash-card lg:col-span-7">
          <h2 className="mb-4 flex items-center gap-2 text-base font-bold text-slate-900">
            <Calendar className="h-5 w-5 text-indigo-600" /> Scheduled Sessions
          </h2>
          <div className="space-y-3">
            {sessions.map((s) => (
              <div key={s.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 px-4 py-3 text-sm">
                <div>
                  <p className="font-bold text-slate-900">{s.title}</p>
                  <p className="text-xs text-slate-500">{s.session_date} • {s.start_time}–{s.end_time} • {s.room_name}</p>
                </div>
                <Badge tone={s.status === 'completed' ? 'emerald' : 'indigo'} className="capitalize">{s.status}</Badge>
              </div>
            ))}
          </div>
        </div>

        <div className="dash-card lg:col-span-5">
          <h2 className="mb-4 flex items-center gap-2 text-base font-bold text-slate-900">
            <Building2 className="h-5 w-5 text-[#f58a1f]" /> Rooms & Labs
          </h2>
          <div className="space-y-3">
            {resources.map((r) => (
              <div key={r.id} className="rounded-xl bg-slate-50 p-3.5 text-sm">
                <div className="flex items-center justify-between">
                  <strong className="text-slate-900">{r.name}</strong>
                  <Badge tone={r.status === 'available' ? 'emerald' : 'orange'} className="capitalize">{r.status}</Badge>
                </div>
                <p className="mt-1 text-xs text-slate-500">Capacity: {r.capacity} • {r.location}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
