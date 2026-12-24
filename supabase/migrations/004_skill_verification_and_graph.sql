-- Capacity Connect v4 — Skill Verification & Knowledge Graph Opportunities Schema
-- Reuses existing `profiles`, `courses`, `trainer_profiles`, `trainee_profiles`, `projects`, `skills`, `learning_resources`, `mentor_profiles`.

-- 1. Skill Verification Records (never auto-verifies on profile add!)
create table if not exists public.skill_verifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  skill_name text not null,
  category text not null default 'technical' check (category in ('technical', 'soft')),
  status text not null default 'self_reported' check (status in ('self_reported', 'pending_review', 'assessment_verified', 'trainer_verified', 'project_verified', 'rejected')),
  method text not null default 'self_reported' check (method in ('self_reported', 'assessment', 'coding_challenge', 'trainer_eval', 'project', 'peer_endorsement', 'course_completion')),
  proficiency integer not null default 50 check (proficiency between 0 and 100),
  evidence_url text default '',
  evidence_notes text default '',
  assessment_score integer,
  reviewer_id uuid references public.profiles(id) on delete set null,
  reviewer_name text default '',
  reviewer_note text default '',
  verified_at timestamptz,
  endorsements_count integer not null default 0,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, skill_name)
);
create index if not exists idx_skill_verif_user on public.skill_verifications(user_id, status);

-- 2. Immutable Verification History Audit Log
create table if not exists public.skill_verification_events (
  id uuid primary key default gen_random_uuid(),
  verification_id uuid not null references public.skill_verifications(id) on delete cascade,
  actor_id uuid references public.profiles(id) on delete set null,
  actor_name text not null,
  event_type text not null,
  from_status text,
  to_status text not null,
  note text default '',
  created_at timestamptz not null default now()
);
create index if not exists idx_skill_verif_events on public.skill_verification_events(verification_id, created_at desc);

-- 3. Career Opportunities & Internships (connects Knowledge Graph nodes!)
create table if not exists public.career_opportunities (
  id uuid primary key default gen_random_uuid(),
  title text not null unique,
  organization text not null,
  opportunity_type text not null default 'internship' check (opportunity_type in ('internship', 'full_time', 'project_role', 'fellowship')),
  location text default 'Hybrid / Remote',
  required_skills text[] not null default '{}',
  min_level text default 'Intermediate',
  description text default '',
  is_demo boolean not null default true,
  created_at timestamptz not null default now()
);

grant select on public.skill_verifications, public.skill_verification_events, public.career_opportunities to anon, authenticated;
grant insert, update, delete on public.skill_verifications, public.skill_verification_events, public.career_opportunities to authenticated;

alter table public.skill_verifications enable row level security;
alter table public.skill_verification_events enable row level security;
alter table public.career_opportunities enable row level security;

create policy "read_skill_verifications" on public.skill_verifications for select to anon, authenticated using (true);
create policy "read_skill_verif_events" on public.skill_verification_events for select to anon, authenticated using (true);
create policy "read_career_opportunities" on public.career_opportunities for select to anon, authenticated using (true);

create policy "own_or_reviewer_write_skill_verif" on public.skill_verifications for insert to authenticated
  with check (user_id = (select private.current_profile_id()) and status in ('self_reported','pending_review'));
create policy "own_or_reviewer_update_skill_verif" on public.skill_verifications for update to authenticated
  using (user_id = (select private.current_profile_id()) or (select private.is_admin()) or exists (select 1 from public.profiles p where p.auth_user_id = (select auth.uid()) and p.role = 'trainer'))
  with check (user_id = (select private.current_profile_id()) or (select private.is_admin()) or exists (select 1 from public.profiles p where p.auth_user_id = (select auth.uid()) and p.role = 'trainer'));
create policy "auth_insert_verif_events" on public.skill_verification_events for insert to authenticated
  with check (true);
create policy "admin_manage_opportunities" on public.career_opportunities for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
