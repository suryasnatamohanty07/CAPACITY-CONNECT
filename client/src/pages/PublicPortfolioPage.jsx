import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Award, ExternalLink, Github, Layers } from 'lucide-react';
import { supabase } from '../services/supabaseClient';
import { BrandLogo } from '../components/BrandElements';
import { Avatar, Badge, LoadingState } from '../components/UIPrimitives';

export default function PublicPortfolioPage() {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const [profRes, projRes, certRes, xpRes] = await Promise.all([
          supabase.from('profiles').select('id, full_name, role, avatar_url, streak_days').eq('id', id).maybeSingle(),
          supabase.from('projects').select('*').eq('trainee_id', id).eq('is_public', true).order('created_at', { ascending: false }),
          supabase.from('certificates').select('*').eq('trainee_id', id).order('issue_date', { ascending: false }),
          supabase.from('user_xp').select('points').eq('user_id', id),
        ]);
        const totalXp = (xpRes.data || []).reduce((s, r) => s + (r.points || 0), 0);
        setData({
          profile: profRes.data || { full_name: 'Verified Learner', streak_days: 0 },
          projects: projRes.data || [],
          certificates: certRes.data || [],
          totalXp,
        });
      } catch (_) {
        setData(null);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  return (
    <div className="min-h-screen bg-[#f6f7fb]">
      <header className="bg-chalk-grid border-b border-white/10 px-6 py-4">
        <div className="mx-auto flex max-w-5xl items-center justify-between">
          <Link to="/"><BrandLogo light /></Link>
          <Link to="/" className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-200 hover:text-white">
            <ArrowLeft className="h-4 w-4" /> Home
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-10">
        {loading ? (
          <LoadingState label="Loading skill portfolio..." />
        ) : !data ? (
          <div className="dash-card text-center">Portfolio not found.</div>
        ) : (
          <div className="space-y-6">
            <div className="bg-chalk-grid flex flex-wrap items-center justify-between gap-5 rounded-3xl p-8 text-white shadow-card">
              <div className="flex items-center gap-4">
                <Avatar name={data.profile.full_name} src={data.profile.avatar_url} size="xl" />
                <div>
                  <Badge tone="emerald" className="uppercase">Verified Skill Portfolio</Badge>
                  <h1 className="mt-2 text-2xl font-extrabold sm:text-3xl">{data.profile.full_name}</h1>
                  <p className="text-sm text-slate-300">Capacity Connect Learner • {data.profile.streak_days || 0}-day streak</p>
                </div>
              </div>
              <div className="rounded-2xl border border-white/15 bg-white/10 px-6 py-3 text-center">
                <p className="font-display-bold text-3xl text-[#f9b932]">{data.totalXp}</p>
                <p className="text-xs font-bold uppercase text-slate-200">Total XP</p>
              </div>
            </div>

            <div className="grid gap-6 lg:grid-cols-12">
              <div className="space-y-4 lg:col-span-7">
                <h2 className="flex items-center gap-2 text-lg font-extrabold text-slate-900">
                  <Layers className="h-5 w-5 text-indigo-600" /> Practical Projects ({data.projects.length})
                </h2>
                {data.projects.length === 0 ? (
                  <div className="dash-card text-sm text-slate-500">No public projects published yet.</div>
                ) : (
                  data.projects.map((p) => (
                    <div key={p.id} className="dash-card space-y-2.5">
                      <h3 className="text-base font-bold text-slate-900">{p.title}</h3>
                      <p className="text-sm text-slate-600">{p.description}</p>
                      <div className="flex flex-wrap gap-1.5">
                        {(p.tech_stack || []).map((t) => <Badge key={t} tone="indigo">{t}</Badge>)}
                      </div>
                      <div className="flex gap-3 pt-2 text-xs font-bold">
                        {p.github_url && (
                          <a href={p.github_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-slate-700 hover:text-indigo-600">
                            <Github className="h-3.5 w-3.5" /> GitHub
                          </a>
                        )}
                        {p.live_url && (
                          <a href={p.live_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[#2f9e73] hover:underline">
                            <ExternalLink className="h-3.5 w-3.5" /> Live Demo
                          </a>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>

              <div className="space-y-4 lg:col-span-5">
                <h2 className="flex items-center gap-2 text-lg font-extrabold text-slate-900">
                  <Award className="h-5 w-5 text-[#f58a1f]" /> Verified Certificates ({data.certificates.length})
                </h2>
                {data.certificates.map((c) => (
                  <Link key={c.id} to={`/verify/${c.certificate_id}`} className="dash-card block transition hover:border-[#3aa17e]">
                    <Badge tone="emerald">{c.grade}</Badge>
                    <h3 className="mt-2 text-sm font-bold text-slate-900">{c.course_title}</h3>
                    <p className="mt-1 text-xs text-slate-500">ID: {c.certificate_id} • Score: {c.score_percentage}%</p>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
