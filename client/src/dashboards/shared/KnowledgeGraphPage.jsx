import React, { useEffect, useMemo, useState } from 'react';
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  useNodesState,
  useEdgesState,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { Compass, Network, Search, Sparkles, X } from 'lucide-react';
import { supabase } from '../../services/supabaseClient';
import { Badge, LoadingState, PageHeader } from '../../components/UIPrimitives';

const NODE_STYLE = {
  trainee: { bg: '#e0f2fe', border: '#0284c7', text: '#0c4a6e', label: 'Trainee' },
  trainer: { bg: '#d1fae5', border: '#059669', text: '#064e3b', label: 'Trainer' },
  mentor: { bg: '#ccfbf1', border: '#0d9488', text: '#134e4a', label: 'Mentor' },
  skill: { bg: '#fef3c7', border: '#d97706', text: '#78350f', label: 'Skill' },
  course: { bg: '#e0e7ff', border: '#4f46e5', text: '#312e81', label: 'Course' },
  project: { bg: '#f3e8ff', border: '#7c3aed', text: '#4c1d95', label: 'Project' },
  resource: { bg: '#f1f5f9', border: '#475569', text: '#0f172a', label: 'Resource' },
  opportunity: { bg: '#ffe4e6', border: '#e11d48', text: '#881337', label: 'Opportunity' },
};

const norm = (s) => String(s || '').toLowerCase().trim();

export default function KnowledgeGraphPage() {
  const [rawData, setRawData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [enabledTypes, setEnabledTypes] = useState(new Set(Object.keys(NODE_STYLE)));
  const [selectedNode, setSelectedNode] = useState(null);
  const [pathSkill, setPathSkill] = useState('Machine Learning');

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const [pRes, tpRes, mRes, cRes, prRes, rRes, oRes, svRes] = await Promise.all([
          supabase.from('profiles').select('id, full_name, role'),
          supabase.from('trainer_profiles').select('user_id, technical_skills, designation'),
          supabase.from('mentor_profiles').select('id, profile_id, expertise, headline'),
          supabase.from('courses').select('id, title, category, trainer_id, required_skills, difficulty'),
          supabase.from('projects').select('id, title, trainee_id, tech_stack'),
          supabase.from('learning_resources').select('id, title, subject, course_id, content_type'),
          supabase.from('career_opportunities').select('id, title, organization, opportunity_type, required_skills'),
          supabase.from('skill_verifications').select('user_id, skill_name, status, proficiency'),
        ]);
        setRawData({
          profiles: pRes.data || [],
          trainerProfiles: tpRes.data || [],
          mentors: mRes.data || [],
          courses: cRes.data || [],
          projects: prRes.data || [],
          resources: rRes.data || [],
          opportunities: oRes.data || [],
          verifications: svRes.data || [],
        });
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const { allNodes, allEdges, skillNames } = useMemo(() => {
    if (!rawData) return { allNodes: [], allEdges: [], skillNames: [] };

    const nodes = [];
    const edges = [];
    const skillSet = new Set();
    const edgeSet = new Set();

    const addEdge = (source, target, label) => {
      const key = `${source}__${target}__${label}`;
      if (edgeSet.has(key)) return;
      edgeSet.add(key);
      edges.push({
        id: key,
        source,
        target,
        label,
        animated: label === 'requires skill' || label === 'develops skill',
        style: { stroke: '#94a3b8', strokeWidth: 1.6 },
        labelStyle: { fontSize: 9, fill: '#475569', fontWeight: 600 },
      });
    };

    const makeNode = (id, type, title, x, y, meta = {}) => {
      const s = NODE_STYLE[type];
      nodes.push({
        id,
        position: { x, y },
        data: { label: `${title}`, type, title, meta },
        style: {
          background: s.bg,
          border: `2px solid ${s.border}`,
          color: s.text,
          borderRadius: 12,
          padding: '8px 12px',
          fontSize: 11,
          fontWeight: 700,
          width: 165,
          textAlign: 'center',
        },
      });
    };

    // Collect core skills from REAL database relationships
    rawData.verifications.forEach((v) => skillSet.add(v.skill_name));
    rawData.courses.forEach((c) => (c.required_skills || []).forEach((s) => skillSet.add(s)));
    rawData.opportunities.forEach((o) => (o.required_skills || []).forEach((s) => skillSet.add(s)));
    const coreSkills = [...skillSet].slice(0, 12);

    // Column 1: Trainees & Projects
    const trainees = rawData.profiles.filter((p) => p.role === 'trainee').slice(0, 4);
    trainees.forEach((t, i) => makeNode(`tr-${t.id}`, 'trainee', t.full_name, 0, i * 110, { role: 'Trainee' }));
    rawData.projects.slice(0, 3).forEach((p, i) => {
      makeNode(`pr-${p.id}`, 'project', p.title, 0, 470 + i * 105, { stack: (p.tech_stack || []).join(', ') });
      if (trainees.some((t) => t.id === p.trainee_id)) addEdge(`tr-${p.trainee_id}`, `pr-${p.id}`, 'built project');
      (p.tech_stack || []).forEach((sk) => {
        const match = coreSkills.find((cs) => norm(cs) === norm(sk));
        if (match) addEdge(`pr-${p.id}`, `sk-${norm(match)}`, 'requires skill');
      });
    });

    // Column 2: Skills (central hub!)
    coreSkills.forEach((sk, i) => {
      makeNode(`sk-${norm(sk)}`, 'skill', sk, 280, i * 82, { category: 'Skill Competency' });
    });

    // Link trainees -> verified/reported skills
    rawData.verifications.forEach((v) => {
      if (trainees.some((t) => t.id === v.user_id) && coreSkills.some((cs) => norm(cs) === norm(v.skill_name))) {
        addEdge(`tr-${v.user_id}`, `sk-${norm(v.skill_name)}`, `${v.proficiency}% (${v.status.replace('_', ' ')})`);
      }
    });

    // Column 3: Courses & Resources
    rawData.courses.slice(0, 6).forEach((c, i) => {
      makeNode(`cr-${c.id}`, 'course', c.title, 560, i * 115, { category: c.category, difficulty: c.difficulty });
      (c.required_skills || []).forEach((sk) => {
        const match = coreSkills.find((cs) => norm(cs) === norm(sk));
        if (match) addEdge(`cr-${c.id}`, `sk-${norm(match)}`, 'develops skill');
      });
    });
    rawData.resources.slice(0, 4).forEach((r, i) => {
      makeNode(`rs-${r.id}`, 'resource', r.title, 560, 710 + i * 95, { contentType: r.content_type });
      if (rawData.courses.slice(0, 6).some((c) => c.id === r.course_id)) {
        addEdge(`rs-${r.id}`, `cr-${r.course_id}`, 'resource for');
      }
    });

    // Column 4: Trainers & Mentors
    const trainers = rawData.profiles.filter((p) => p.role === 'trainer').slice(0, 5);
    trainers.forEach((tr, i) => {
      const tp = rawData.trainerProfiles.find((x) => x.user_id === tr.id);
      makeNode(`tn-${tr.id}`, 'trainer', tr.full_name, 840, i * 110, { designation: tp?.designation || 'Trainer' });
      (tp?.technical_skills || []).forEach((sk) => {
        const match = coreSkills.find((cs) => norm(cs) === norm(sk));
        if (match) addEdge(`tn-${tr.id}`, `sk-${norm(match)}`, 'teaches skill');
      });
      rawData.courses.slice(0, 6).filter((c) => c.trainer_id === tr.id).forEach((c) => {
        addEdge(`tn-${tr.id}`, `cr-${c.id}`, 'leads course');
      });
    });

    rawData.mentors.slice(0, 2).forEach((m, i) => {
      const prof = rawData.profiles.find((p) => p.id === m.profile_id);
      makeNode(`mn-${m.id}`, 'mentor', `Mentor: ${prof?.full_name || 'Faculty'}`, 840, 590 + i * 110, { headline: m.headline });
      if (trainees[i]) addEdge(`mn-${m.id}`, `tr-${trainees[i].id}`, 'mentors');
    });

    // Column 5: Opportunities & Internships
    rawData.opportunities.forEach((op, i) => {
      makeNode(`op-${op.id}`, 'opportunity', op.title, 1120, i * 130, { org: op.organization, type: op.opportunity_type });
      (op.required_skills || []).forEach((sk) => {
        const match = coreSkills.find((cs) => norm(cs) === norm(sk));
        if (match) addEdge(`op-${op.id}`, `sk-${norm(match)}`, 'requires competency');
      });
    });

    return { allNodes: nodes, allEdges: edges, skillNames: coreSkills };
  }, [rawData]);

  // Apply category + search + highlight connected nodes
  const visibleData = useMemo(() => {
    const q = norm(search);
    const filteredNodes = allNodes.filter((n) => enabledTypes.has(n.data.type));
    const visibleIds = new Set(filteredNodes.map((n) => n.id));
    const connectedIds = new Set();

    const activeFocusId = selectedNode?.id || (q ? filteredNodes.find((n) => norm(n.data.title).includes(q))?.id : null);
    if (activeFocusId) {
      connectedIds.add(activeFocusId);
      allEdges.forEach((e) => {
        if (e.source === activeFocusId) connectedIds.add(e.target);
        if (e.target === activeFocusId) connectedIds.add(e.source);
      });
    }

    const styledNodes = filteredNodes.map((n) => {
      const dim = activeFocusId && !connectedIds.has(n.id);
      return {
        ...n,
        style: {
          ...n.style,
          opacity: dim ? 0.22 : 1,
          boxShadow: activeFocusId === n.id ? '0 0 0 4px rgba(79,70,229,0.45)' : '0 4px 12px rgba(15,23,42,0.08)',
        },
      };
    });

    const styledEdges = allEdges
      .filter((e) => visibleIds.has(e.source) && visibleIds.has(e.target))
      .map((e) => {
        const active = activeFocusId && (e.source === activeFocusId || e.target === activeFocusId);
        return {
          ...e,
          style: {
            stroke: active ? '#4f46e5' : '#cbd5e1',
            strokeWidth: active ? 2.8 : 1.4,
            opacity: activeFocusId && !active ? 0.18 : 1,
          },
        };
      });

    return { styledNodes, styledEdges };
  }, [allNodes, allEdges, enabledTypes, search, selectedNode]);

  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);

  useEffect(() => {
    setNodes(visibleData.styledNodes);
    setEdges(visibleData.styledEdges);
  }, [visibleData, setNodes, setEdges]);

  // Real DB-driven Learning Path Summary (e.g. Machine Learning!)
  const pathInsight = useMemo(() => {
    if (!rawData || !pathSkill) return null;
    const sk = norm(pathSkill);
    const pyCheck = rawData.verifications.find((v) => norm(v.skill_name) === 'python');
    const recCourse = rawData.courses.find((c) => (c.required_skills || []).some((s) => norm(s) === sk) || norm(c.category).includes(sk) || norm(c.title).includes(sk));
    const trainerProf = rawData.trainerProfiles.find((tp) => (tp.technical_skills || []).some((s) => norm(s) === sk));
    const trainerUser = rawData.profiles.find((p) => p.id === trainerProf?.user_id);
    const resources = rawData.resources.filter((r) => norm(r.subject).includes(sk) || r.course_id === recCourse?.id);
    const projects = rawData.projects.filter((p) => (p.tech_stack || []).some((s) => norm(s) === sk));
    const opps = rawData.opportunities.filter((o) => (o.required_skills || []).some((s) => norm(s) === sk));
    return { pyCheck, recCourse, trainerUser, resources, projects, opps };
  }, [rawData, pathSkill]);

  const toggleType = (type) => {
    setEnabledTypes((prev) => {
      const next = new Set(prev);
      if (next.has(type)) next.delete(type);
      else next.add(type);
      return next;
    });
  };

  if (loading) return <LoadingState label="Building live Knowledge Graph from Supabase..." />;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Interactive Knowledge Graph"
        description="Explore real database connections linking trainees, trainers, mentors, skills, courses, projects, resources, and career opportunities."
        actions={<Badge tone="emerald">{allNodes.length} Nodes • {allEdges.length} Live Links</Badge>}
      />

      {/* Search + Category Filters */}
      <div className="dash-card space-y-3">
        <div className="flex flex-wrap gap-3">
          <div className="relative min-w-[220px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search skill, course, trainer, or opportunity..." className="dash-input pl-9" />
          </div>
          <div className="flex items-center gap-2">
            <Compass className="h-4 w-4 text-indigo-600" />
            <select value={pathSkill} onChange={(e) => setPathSkill(e.target.value)} className="dash-input !w-auto">
              {skillNames.map((sk) => <option key={sk} value={sk}>Path to: {sk}</option>)}
            </select>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {Object.entries(NODE_STYLE).map(([type, meta]) => {
            const active = enabledTypes.has(type);
            return (
              <button
                key={type}
                type="button"
                onClick={() => toggleType(type)}
                className={`rounded-full border px-3 py-1 text-xs font-bold transition ${active ? '' : 'opacity-40'}`}
                style={{ backgroundColor: meta.bg, borderColor: meta.border, color: meta.text }}
              >
                {meta.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Graph + Path Finder Drawer */}
      <div className="grid gap-5 lg:grid-cols-12">
        <div className="dash-card !p-0 overflow-hidden lg:col-span-8" style={{ height: 560 }}>
          <ReactFlow
            nodes={nodes}
            edges={edges}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onNodeClick={(_, node) => setSelectedNode(node)}
            onPaneClick={() => setSelectedNode(null)}
            fitView
          >
            <Background color="#cbd5e1" gap={20} />
            <Controls />
            <MiniMap nodeStrokeWidth={2} />
          </ReactFlow>
        </div>

        <div className="space-y-4 lg:col-span-4">
          {/* Selected Node Detail Card */}
          {selectedNode && (
            <div className="dash-card border-2 border-indigo-500 space-y-2">
              <div className="flex items-start justify-between">
                <div>
                  <Badge tone="indigo" className="uppercase">{selectedNode.data.type}</Badge>
                  <h3 className="mt-1.5 text-base font-extrabold text-slate-900">{selectedNode.data.title}</h3>
                </div>
                <button type="button" onClick={() => setSelectedNode(null)} className="text-slate-400 hover:text-slate-700"><X className="h-4 w-4" /></button>
              </div>
              <p className="text-xs text-slate-600">
                Connected links: <strong>{edges.filter((e) => e.source === selectedNode.id || e.target === selectedNode.id).length}</strong>
              </p>
              {Object.entries(selectedNode.data.meta || {}).map(([k, v]) => (
                v ? <p key={k} className="text-xs text-slate-600"><span className="capitalize font-semibold">{k}:</span> {String(v)}</p> : null
              ))}
            </div>
          )}

          {/* Learning Path Finder Summary */}
          <div className="dash-card space-y-3">
            <h3 className="flex items-center gap-2 text-sm font-extrabold uppercase tracking-wide text-indigo-700">
              <Sparkles className="h-4 w-4" /> Path Finder: {pathSkill}
            </h3>
            {pathInsight && (
              <div className="space-y-2.5 text-xs text-slate-700">
                <div className="rounded-xl bg-sky-50 p-3">
                  <p className="font-bold text-sky-900">1. Prerequisite Check</p>
                  <p>{pathInsight.pyCheck ? `Python verified at ${pathInsight.pyCheck.proficiency}% (${pathInsight.pyCheck.status.replace('_', ' ')}).` : 'Take a Python baseline test in Skill Verification.'}</p>
                </div>
                <div className="rounded-xl bg-indigo-50 p-3">
                  <p className="font-bold text-indigo-900">2. Recommended Course</p>
                  <p>{pathInsight.recCourse ? `${pathInsight.recCourse.title} (${pathInsight.recCourse.difficulty})` : 'Explore Training Marketplace for matching courses.'}</p>
                </div>
                <div className="rounded-xl bg-emerald-50 p-3">
                  <p className="font-bold text-emerald-900">3. Available Trainer</p>
                  <p>{pathInsight.trainerUser ? pathInsight.trainerUser.full_name : 'Check Smart Trainer Matching'}</p>
                </div>
                <div className="rounded-xl bg-slate-50 p-3">
                  <p className="font-bold text-slate-900">4. Learning Resources ({pathInsight.resources.length})</p>
                  <p>{pathInsight.resources.slice(0, 2).map((r) => r.title).join(', ') || 'Check Resource Library'}</p>
                </div>
                <div className="rounded-xl bg-purple-50 p-3">
                  <p className="font-bold text-purple-900">5. Practical Projects ({pathInsight.projects.length})</p>
                  <p>{pathInsight.projects.map((p) => p.title).join(', ') || 'Build a capstone project in Skill Portfolio'}</p>
                </div>
                <div className="rounded-xl bg-rose-50 p-3">
                  <p className="font-bold text-rose-900">6. Matching Opportunities ({pathInsight.opps.length})</p>
                  <p>{pathInsight.opps.map((o) => `${o.title} (${o.organization})`).join(', ') || 'Check back for new openings'}</p>
                </div>
              </div>
            )}
            <p className="flex items-center gap-1 text-[11px] text-slate-400"><Network className="h-3.5 w-3.5" /> Demo graph edges derived directly from Supabase tables.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
