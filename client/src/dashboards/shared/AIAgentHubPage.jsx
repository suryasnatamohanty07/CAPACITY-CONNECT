import React, { useEffect, useState } from 'react';
import {
  Activity,
  Bot,
  CheckCircle2,
  ClipboardCheck,
  Compass,
  Play,
  ShieldAlert,
  ShieldCheck,
  Target,
  UserPlus,
  Workflow,
  XCircle,
} from 'lucide-react';
import { supabase } from '../../services/supabaseClient';
import { invokeAgents, recordAudit } from '../../services/aiService';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { Badge, PageHeader } from '../../components/UIPrimitives';

const AGENTS = [
  { key: 'orchestrate', name: 'Multi-Agent Career Orchestrator', role: 'Chains Career → Skill → Learning → Assessment agents', icon: Workflow, color: 'bg-indigo-600', perms: 'Read catalog, career paths & verified skills' },
  { key: 'learning', name: 'Learning Agent', role: 'Personalized plans, course matching & concept guidance', icon: Bot, color: 'bg-blue-600', perms: 'Read published courses' },
  { key: 'skill', name: 'Skill Intelligence Agent', role: 'Analyzes verified vs missing skills & project evidence', icon: Target, color: 'bg-teal-600', perms: 'Read skill verifications' },
  { key: 'career', name: 'Career Agent', role: 'Maps target roles, milestones & effort estimates', icon: Compass, color: 'bg-purple-600', perms: 'Read career templates' },
  { key: 'mentor', name: 'Mentor Agent', role: 'Matches trainees with available mentors by expertise', icon: UserPlus, color: 'bg-emerald-600', perms: 'Read mentor profiles' },
  { key: 'assessment', name: 'Assessment Agent', role: 'Recommends quizzes, project reviews & revision checkpoints', icon: ClipboardCheck, color: 'bg-amber-600', perms: 'Read assessments metadata' },
  { key: 'admin', name: 'Admin Intelligence Agent', role: 'Surfaces department skill gaps & workforce insights', icon: Activity, color: 'bg-slate-800', perms: 'Admin: read dept aggregates' },
  { key: 'compliance', name: 'Compliance Agent', role: 'Flags overdue mandatory courses & expiring credentials', icon: ShieldAlert, color: 'bg-rose-600', perms: 'Approval required for reminders' },
];

const SUGGESTIONS = [
  'How can I become a Data Scientist?',
  'Plan my transition to AI Engineer',
  'Which departments have the largest skill gaps?',
  'Check overdue mandatory compliance assignments',
];

export default function AIAgentHubPage({ role = 'trainee' }) {
  const { user } = useAuth();
  const toast = useToast();
  const [selected, setSelected] = useState('orchestrate');
  const [query, setQuery] = useState('How can I become a Data Scientist?');
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState(null);
  const [logs, setLogs] = useState([]);

  const loadLogs = async () => {
    const { data } = await supabase
      .from('ai_agent_logs')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(12);
    setLogs(data || []);
  };

  useEffect(() => {
    loadLogs();
  }, []);

  const visibleAgents = role === 'admin'
    ? AGENTS
    : role === 'trainer'
    ? AGENTS.filter((a) => !['admin'].includes(a.key))
    : AGENTS.filter((a) => !['admin', 'compliance'].includes(a.key));

  const runAgent = async (overrideQuery) => {
    const q = (overrideQuery ?? query).trim();
    if (!q) return toast.warning('Enter a goal or command for the agent.');
    setRunning(true);
    try {
      const res = await invokeAgents(selected, q, { role });
      if (!res?.success) {
        toast.error(res?.message || 'Agent run failed.');
        return;
      }
      setResult(res);
      toast.success(`Executed ${selected} in ${res.latencyMs || 0}ms via Supabase Edge Function.`);
      // Best-effort log when real Supabase auth session is active
      const { data: sess } = await supabase.auth.getSession();
      if (sess?.session) {
        await supabase.from('ai_agent_logs').insert({
          user_id: user?._id || user?.id,
          actor_name: user?.fullName || 'User',
          agent_key: selected,
          action_summary: q.slice(0, 140),
          status: selected === 'compliance' ? 'awaiting_approval' : 'completed',
          requires_approval: selected === 'compliance',
          metadata: { steps: res.steps?.length || 0, mode: res.mode },
        });
        await supabase.from('ai_usage_logs').insert({
          user_id: user?._id || user?.id,
          feature_name: `ai-agents (${selected})`,
          provider: res.llmConfigured ? 'llm+postgres' : 'supabase-postgres',
          model_name: res.mode,
          status: 'ok',
          latency_ms: res.latencyMs || 0,
        });
        loadLogs();
      }
    } finally {
      setRunning(false);
    }
  };

  const decideLog = async (log, status) => {
    const { data: sess } = await supabase.auth.getSession();
    if (!sess?.session) return toast.info('Sign in with a verified Admin Supabase Auth account to approve/reject agent actions.');
    const { error } = await supabase
      .from('ai_agent_logs')
      .update({ status, approved_by: user?._id || user?.id })
      .eq('id', log.id);
    if (error) return toast.error(error.message);
    await recordAudit(user, `AGENT_ACTION_${status.toUpperCase()}`, 'ai_agent_logs', log.id, { agent: log.agent_key });
    toast.success(`Action ${status}.`);
    loadLogs();
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="AI Agent Hub"
        subtitle="Specialized, permission-scoped AI agents orchestrated securely via the live Supabase `ai-agents` Edge Function. Zero arbitrary SQL execution; sensitive actions require human approval."
      />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {visibleAgents.map((a) => {
          const Icon = a.icon;
          const active = selected === a.key;
          return (
            <button
              key={a.key}
              type="button"
              onClick={() => setSelected(a.key)}
              className={`dash-card flex flex-col items-start gap-2.5 text-left transition hover:-translate-y-0.5 ${
                active ? 'border-2 border-indigo-600 ring-2 ring-indigo-100' : ''
              }`}
            >
              <div className="flex w-full items-center justify-between">
                <span className={`flex h-9 w-9 items-center justify-center rounded-xl text-white ${a.color}`}>
                  <Icon className="h-4.5 w-4.5" />
                </span>
                <Badge tone={active ? 'indigo' : 'emerald'}>{active ? 'Selected' : 'Active'}</Badge>
              </div>
              <div>
                <p className="text-sm font-bold text-slate-900">{a.name}</p>
                <p className="mt-0.5 text-xs text-slate-500">{a.role}</p>
              </div>
              <p className="mt-auto text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                Scope: {a.perms}
              </p>
            </button>
          );
        })}
      </div>

      <div className="dash-card space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-bold text-slate-900">Run Controlled Agent Workflow</h2>
          <Badge tone="sky">Server-Side Edge Function: ai-agents</Badge>
        </div>

        <div className="flex flex-wrap gap-2">
          {SUGGESTIONS.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => { setQuery(s); runAgent(s); }}
              className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-semibold text-slate-700 hover:border-indigo-300 hover:bg-indigo-50"
            >
              {s}
            </button>
          ))}
        </div>

        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Ask an agent or describe your goal..."
            className="dash-input flex-1"
            onKeyDown={(e) => e.key === 'Enter' && runAgent()}
          />
          <button type="button" onClick={() => runAgent()} disabled={running} className="btn-primary shrink-0">
            <Play className="h-4 w-4" /> {running ? 'Orchestrating...' : 'Execute Agent'}
          </button>
        </div>

        {result && (
          <div className="space-y-3 rounded-2xl border border-indigo-100 bg-indigo-50/40 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-indigo-600" />
                <span className="text-sm font-bold text-slate-900">Structured Agent Report</span>
              </div>
              <div className="flex gap-2">
                <Badge tone={result.llmConfigured ? 'emerald' : 'orange'}>
                  {result.llmConfigured ? 'LLM + Postgres' : 'Deterministic Postgres Mode'}
                </Badge>
                <Badge tone="slate">{result.latencyMs}ms</Badge>
              </div>
            </div>
            <p className="text-xs text-slate-600">{result.note}</p>

            <div className="grid gap-3 md:grid-cols-2">
              {(result.steps || []).map((st, idx) => (
                <div key={idx} className="rounded-xl border border-white bg-white p-3.5 shadow-sm">
                  <div className="flex items-center gap-2">
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-indigo-600 text-xs font-bold text-white">
                      {idx + 1}
                    </span>
                    <p className="text-sm font-bold text-slate-900">{st.title}</p>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-slate-600">{st.summary}</p>
                  {st.data?.requiresApproval && (
                    <div className="mt-2 inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-800">
                      <ShieldAlert className="h-3.5 w-3.5" /> Human Approval Required
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="dash-card">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900">Agent Execution & Approval Log</h2>
          <Badge tone="slate">{logs.length} recent</Badge>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-100 text-[11px] uppercase text-slate-500">
                <th className="py-2 pr-3">Agent</th>
                <th className="py-2 pr-3">Actor</th>
                <th className="py-2 pr-3">Summary</th>
                <th className="py-2 pr-3">Status</th>
                {role === 'admin' && <th className="py-2">Approval</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {logs.map((l) => (
                <tr key={l.id}>
                  <td className="py-2.5 pr-3 font-bold capitalize text-slate-800">{l.agent_key}</td>
                  <td className="py-2.5 pr-3 text-slate-600">{l.actor_name || 'System'}</td>
                  <td className="py-2.5 pr-3 text-slate-700">
                    {l.action_summary}
                    {l.is_demo && <span className="ml-1.5 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-500">demo</span>}
                  </td>
                  <td className="py-2.5 pr-3">
                    <Badge tone={l.status === 'completed' || l.status === 'approved' ? 'emerald' : l.status === 'awaiting_approval' ? 'orange' : 'rose'}>
                      {l.status.replace('_', ' ')}
                    </Badge>
                  </td>
                  {role === 'admin' && (
                    <td className="py-2.5">
                      {l.status === 'awaiting_approval' ? (
                        <div className="flex gap-1.5">
                          <button type="button" onClick={() => decideLog(l, 'approved')} className="rounded-lg bg-emerald-50 p-1 text-emerald-700 hover:bg-emerald-100" title="Approve">
                            <CheckCircle2 className="h-4 w-4" />
                          </button>
                          <button type="button" onClick={() => decideLog(l, 'rejected')} className="rounded-lg bg-rose-50 p-1 text-rose-700 hover:bg-rose-100" title="Reject">
                            <XCircle className="h-4 w-4" />
                          </button>
                        </div>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
