import { supabase } from './supabaseClient';

/**
 * Calls the secure server-side Supabase Edge Function `ai-assistant`.
 * Never exposes LLM API keys to the browser.
 */
export async function invokeAI(task, payload = {}, language = 'en') {
  if (!supabase) {
    return {
      success: false,
      configured: false,
      message: 'Supabase is not configured in this environment.',
    };
  }
  try {
    const { data: sessionData } = await supabase.auth.getSession();
    if (!sessionData?.session?.access_token) {
      return {
        success: false,
        configured: false,
        needsAuth: true,
        message:
          'Sign in with a verified Supabase Auth account (via /register or /login) to invoke the live server-side AI Edge Function. Configure GEMINI_API_KEY or OPENAI_API_KEY in Supabase Edge Function Secrets to enable LLM generation.',
      };
    }

    const { data, error } = await supabase.functions.invoke('ai-assistant', {
      body: { task, language, payload },
    });

    if (error) {
      return {
        success: false,
        configured: false,
        message: error.message || 'AI Edge Function call failed.',
      };
    }
    return data;
  } catch (err) {
    return {
      success: false,
      configured: false,
      message: err?.message || 'Unable to reach AI Edge Function.',
    };
  }
}

/**
 * Calls the live Supabase Edge Function `ai-agents` for Phase 3 multi-agent orchestration,
 * project-to-skill mapping, and resume text analysis (strictly whitelisted Postgres queries).
 */
export async function invokeAgents(agent = 'orchestrate', query = '', context = {}) {
  if (!supabase) {
    return { success: false, message: 'Supabase client is not configured.' };
  }
  try {
    const { data, error } = await supabase.functions.invoke('ai-agents', {
      body: { agent, query, context },
    });
    if (error) {
      return { success: false, message: error.message || 'ai-agents call failed.' };
    }
    return data;
  } catch (err) {
    return { success: false, message: err?.message || 'Unable to reach ai-agents function.' };
  }
}

/**
 * Transparent weighted opportunity matching score (never auto-rejects applicants).
 */
export function computeOpportunityMatch(requiredSkills = [], verifiedSkills = [], allSkills = []) {
  const req = (requiredSkills || []).map((s) => s.toLowerCase());
  if (!req.length) return { score: 50, matched: [], missing: [], explanation: 'General eligibility opportunity.' };
  const verSet = new Set((verifiedSkills || []).map((s) => s.toLowerCase()));
  const anySet = new Set((allSkills || []).map((s) => s.toLowerCase()));
  const matched = [];
  const partial = [];
  const missing = [];
  requiredSkills.forEach((s) => {
    const key = s.toLowerCase();
    if (verSet.has(key)) matched.push(s);
    else if (anySet.has(key)) partial.push(s);
    else missing.push(s);
  });
  const score = Math.min(100, Math.round(((matched.length * 1 + partial.length * 0.6) / req.length) * 100));
  return {
    score,
    matched,
    partial,
    missing,
    explanation: `Matched ${matched.length} verified & ${partial.length} self-reported of ${req.length} required skills. Score is advisory only; human reviewers decide.`,
  };
}

/**
 * Writes an audit event to `audit_logs` (best-effort when authenticated).
 */
export async function recordAudit(user, action, entityType, entityId, details = {}) {
  try {
    if (!supabase || !user) return;
    await supabase.from('audit_logs').insert({
      actor_id: user._id || user.id || null,
      actor_name: user.fullName || 'User',
      actor_role: user.role || 'trainee',
      action,
      entity_type: entityType,
      entity_id: String(entityId || ''),
      details,
    });
  } catch (_) {}
}

export const ROLE_BENCHMARKS = {
  'AI Engineer': ['Python', 'Machine Learning', 'Deep Learning', 'NLP', 'Statistics', 'AWS', 'Communication', 'Problem Solving'],
  'Full-Stack Developer': ['React', 'JavaScript', 'Node.js', 'SQL', 'OWASP Security', 'Docker', 'Communication', 'Problem Solving'],
  'Data Analyst': ['SQL', 'Power BI', 'Python', 'Statistics', 'Communication', 'Problem Solving'],
  'Cloud / DevOps Engineer': ['Docker', 'Kubernetes', 'AWS', 'Python', 'OWASP Security', 'Communication', 'Problem Solving'],
  'Cybersecurity Analyst': ['OWASP Security', 'Python', 'Docker', 'AWS', 'Communication', 'Problem Solving'],
};

export const INTERVIEW_QUESTION_BANK = {
  'AI Engineer': [
    'Explain the tradeoff between precision and recall on an imbalanced fraud detection dataset.',
    'How do you detect and mitigate overfitting during neural network training?',
    'Describe how embeddings and retrieval-augmented generation (RAG) reduce hallucinations.',
  ],
  'Full-Stack Developer': [
    'How do you protect a REST API against SQL injection, XSS, and privilege escalation?',
    'Compare client-side state management options in React for medium vs large apps.',
    'Walk through how JWT authentication and Row Level Security complement each other.',
  ],
  'Data Analyst': [
    'Explain the difference between WHERE and HAVING clauses in SQL aggregations.',
    'How would you design an executive KPI dashboard for monthly learner retention?',
    'When is a median more informative than an arithmetic mean?',
  ],
  'Cloud / DevOps Engineer': [
    'How do Kubernetes Pods, Deployments, and Services work together for zero-downtime rollouts?',
    'Why are multi-stage Docker builds useful for production security and performance?',
    'What signals would you alert on first for a web API SLO?',
  ],
  'Cybersecurity Analyst': [
    'Walk through how you would triage an authentication brute-force spike.',
    'Why must passwords be hashed with salted adaptive algorithms instead of SHA-256?',
    'Explain the principle of least privilege in cloud IAM and database RLS policies.',
  ],
};
