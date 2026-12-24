import React from 'react';
import { AlertTriangle, CheckCircle2, Info, MessageCircle } from 'lucide-react';
import { Badge, PageHeader } from '../../components/UIPrimitives';

const SAMPLE_RISK_EVALS = [
  { name: 'Arjun Das', course: 'Enterprise Cybersecurity', attendance: 58, completion: 38, trend: 'Declining', risk: 'High Risk', tone: 'rose', reason: 'Below 60% attendance and 1 overdue MCQ checkpoint.', action: 'Schedule 1:1 mentor check-in & offer flexible session recording.' },
  { name: 'Kabir Rao', course: 'Cloud Infrastructure & K8s', attendance: 72, completion: 60, trend: 'Stable', risk: 'Medium Risk', tone: 'orange', reason: 'Missed last live lab session; 2 modules remaining.', action: 'Send automated reminder with Kubernetes cheat sheet.' },
  { name: 'Aarav Mehta', course: 'Applied AI Foundations', attendance: 94, completion: 100, trend: 'Rising', risk: 'Low Risk', tone: 'emerald', reason: 'Consistent attendance, 95% score, 9-day learning streak.', action: 'No intervention needed — nominate for peer mentoring.' },
  { name: 'Diya Patel', course: 'Full-Stack MERN Engineering', attendance: 90, completion: 100, trend: 'Rising', risk: 'Low Risk', tone: 'emerald', reason: 'Completed all modules and submitted Distinction capstone.', action: 'Recommend advanced Architecture or DevOps pathway.' },
];

export default function AdminDropoutPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="AI Dropout Risk Detection"
        description="Early-warning engagement signals to help trainers offer timely human support."
      />

      <div className="flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-medium text-amber-900">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
        <span>
          <strong>Supportive Use Policy:</strong> Risk flags highlight trainees who may benefit from outreach or scheduling flexibility. The system <strong>never</strong> automatically penalizes or removes any trainee.
        </span>
      </div>

      <div className="space-y-4">
        {SAMPLE_RISK_EVALS.map((r) => (
          <div key={r.name} className={`dash-card ${r.tone === 'rose' ? 'border-l-4 border-l-rose-500' : r.tone === 'orange' ? 'border-l-4 border-l-amber-500' : 'border-l-4 border-l-emerald-500'}`}>
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  {r.tone === 'emerald' ? <CheckCircle2 className="h-5 w-5 text-emerald-600" /> : <AlertTriangle className={`h-5 w-5 ${r.tone === 'rose' ? 'text-rose-500' : 'text-amber-500'}`} />}
                  <h3 className="text-base font-extrabold text-slate-900">{r.name}</h3>
                  <Badge tone={r.tone}>{r.risk}</Badge>
                </div>
                <p className="mt-1 text-xs font-semibold text-slate-500">{r.course} • Attendance: {r.attendance}% • Completion: {r.completion}% • Trend: {r.trend}</p>
                <p className="mt-2 text-sm text-slate-700"><strong>Reason:</strong> {r.reason}</p>
                <p className="mt-1 text-sm text-indigo-700"><strong>Recommended Intervention:</strong> {r.action}</p>
              </div>
              <button type="button" className="btn-secondary !py-1.5 !px-3 text-xs">
                <MessageCircle className="h-3.5 w-3.5" /> Reach Out
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
