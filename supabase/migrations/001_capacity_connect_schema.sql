-- Capacity Connect — Full PostgreSQL Schema & Row Level Security for Supabase
-- Mirrors all 15 domain collections with UUID PKs, constraints, indexes, and RLS.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- 1. PROFILES (extends auth.users; also allows seeded demo faculty/learners)
-- ---------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key default gen_random_uuid(),
  auth_user_id uuid unique references auth.users(id) on delete set null,
  full_name text not null,
  email text not null unique,
  phone text default '',
  role text not null default 'trainee' check (role in ('trainee', 'trainer', 'admin')),
  approval_status text not null default 'pending' check (approval_status in ('pending', 'approved', 'rejected')),
  is_active boolean not null default true,
  avatar_url text default '',
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_profiles_role_approval on public.profiles(role, approval_status);
create index if not exists idx_profiles_auth_user_id on public.profiles(auth_user_id);

-- ---------------------------------------------------------------------------
-- 2. TRAINEE PROFILES
-- ---------------------------------------------------------------------------
create table if not exists public.trainee_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.profiles(id) on delete cascade,
  profile_photo_url text default '',
  institution text default '',
  education_summary text default '',
  qualifications jsonb not null default '[]'::jsonb,
  work_experience jsonb not null default '[]'::jsonb,
  professional_interests text[] not null default '{}',
  technical_skills text[] not null default '{}',
  soft_skills text[] not null default '{}',
  certifications jsonb not null default '[]'::jsonb,
  career_objectives text default '',
  resume_url text default '',
  resume_file_name text default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- 3. TRAINER PROFILES
-- ---------------------------------------------------------------------------
create table if not exists public.trainer_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.profiles(id) on delete cascade,
  profile_photo_url text default '',
  designation text default 'Senior Trainer',
  qualifications jsonb not null default '[]'::jsonb,
  experience_years integer not null default 0 check (experience_years >= 0 and experience_years <= 60),
  professional_experience text default '',
  areas_of_expertise text[] not null default '{}',
  technical_skills text[] not null default '{}',
  soft_skills text[] not null default '{}',
  subjects_taught text[] not null default '{}',
  certifications jsonb not null default '[]'::jsonb,
  bio text default '',
  linkedin_url text default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_trainer_profiles_skills on public.trainer_profiles using gin(technical_skills);
create index if not exists idx_trainer_profiles_expertise on public.trainer_profiles using gin(areas_of_expertise);

-- ---------------------------------------------------------------------------
-- 4. COURSES
-- ---------------------------------------------------------------------------
create table if not exists public.courses (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  slug text,
  description text not null,
  trainer_id uuid references public.profiles(id) on delete set null,
  category text not null,
  subject text default '',
  difficulty text not null default 'Beginner' check (difficulty in ('Beginner', 'Intermediate', 'Advanced')),
  duration text not null default '4 Weeks',
  thumbnail_url text default '',
  learning_objectives text[] not null default '{}',
  required_skills text[] not null default '{}',
  modules jsonb not null default '[]'::jsonb,
  min_pass_percentage integer not null default 60 check (min_pass_percentage between 0 and 100),
  status text not null default 'published' check (status in ('draft', 'pending_review', 'published', 'rejected', 'archived')),
  featured boolean not null default false,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_courses_status_featured on public.courses(status, featured);
create index if not exists idx_courses_trainer on public.courses(trainer_id);
create index if not exists idx_courses_category on public.courses(category, difficulty);

-- ---------------------------------------------------------------------------
-- 5. ENROLLMENTS
-- ---------------------------------------------------------------------------
create table if not exists public.enrollments (
  id uuid primary key default gen_random_uuid(),
  trainee_id uuid not null references public.profiles(id) on delete cascade,
  course_id uuid not null references public.courses(id) on delete cascade,
  completion_percentage integer not null default 0 check (completion_percentage between 0 and 100),
  completed_module_ids text[] not null default '{}',
  completed_resource_ids text[] not null default '{}',
  status text not null default 'active' check (status in ('active', 'completed', 'dropped')),
  enrolled_at timestamptz not null default now(),
  completed_at timestamptz,
  last_accessed_at timestamptz not null default now(),
  is_demo boolean not null default false,
  unique (trainee_id, course_id)
);

create index if not exists idx_enrollments_course on public.enrollments(course_id, status);
create index if not exists idx_enrollments_trainee on public.enrollments(trainee_id);

-- ---------------------------------------------------------------------------
-- 6. LEARNING RESOURCES
-- ---------------------------------------------------------------------------
create table if not exists public.learning_resources (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text default '',
  subject text not null,
  course_id uuid not null references public.courses(id) on delete cascade,
  uploaded_by uuid references public.profiles(id) on delete set null,
  content_type text not null default 'pdf' check (content_type in ('video', 'pdf', 'ppt', 'doc', 'study_material', 'reference', 'link')),
  file_url text default '',
  external_url text default '',
  original_file_name text default '',
  file_size_bytes bigint not null default 0,
  storage_provider text not null default 'external' check (storage_provider in ('supabase', 'external', 'local')),
  duration_minutes integer not null default 0,
  is_published boolean not null default true,
  views_count integer not null default 0,
  downloads_count integer not null default 0,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_resources_course on public.learning_resources(course_id, is_published);

-- ---------------------------------------------------------------------------
-- 7. ASSESSMENTS (& QUESTIONNAIRES)
-- ---------------------------------------------------------------------------
create table if not exists public.assessments (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text default '',
  instructions text default 'Read every question carefully. Your answers auto-save as you navigate.',
  kind text not null default 'assessment' check (kind in ('assessment', 'questionnaire')),
  course_id uuid not null references public.courses(id) on delete cascade,
  subject text not null,
  created_by uuid references public.profiles(id) on delete set null,
  duration_minutes integer not null default 30 check (duration_minutes between 1 and 300),
  total_marks integer not null default 0,
  pass_percentage integer not null default 50 check (pass_percentage between 0 and 100),
  max_attempts integer not null default 2 check (max_attempts between 1 and 10),
  start_date timestamptz not null default now(),
  deadline timestamptz not null,
  status text not null default 'published' check (status in ('draft', 'published', 'closed')),
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_assessments_course_status on public.assessments(course_id, status);

-- ---------------------------------------------------------------------------
-- 8. QUESTIONS
-- ---------------------------------------------------------------------------
create table if not exists public.questions (
  id uuid primary key default gen_random_uuid(),
  assessment_id uuid not null references public.assessments(id) on delete cascade,
  question_text text not null,
  question_type text not null default 'mcq' check (question_type in ('mcq', 'true_false', 'short_answer')),
  options jsonb not null default '[]'::jsonb,
  correct_option_index integer default 0,
  correct_answer_text text default '',
  marks integer not null default 5 check (marks >= 1),
  explanation text default '',
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists idx_questions_assessment on public.questions(assessment_id, sort_order);

-- ---------------------------------------------------------------------------
-- 9. ASSESSMENT SUBMISSIONS
-- ---------------------------------------------------------------------------
create table if not exists public.assessment_submissions (
  id uuid primary key default gen_random_uuid(),
  assessment_id uuid not null references public.assessments(id) on delete cascade,
  trainee_id uuid not null references public.profiles(id) on delete cascade,
  course_id uuid not null references public.courses(id) on delete cascade,
  attempt_number integer not null default 1,
  status text not null default 'in_progress' check (status in ('in_progress', 'submitted', 'pending_review', 'graded')),
  answers jsonb not null default '[]'::jsonb,
  started_at timestamptz not null default now(),
  submitted_at timestamptz,
  time_spent_seconds integer not null default 0,
  total_questions integer not null default 0,
  correct_count integer not null default 0,
  incorrect_count integer not null default 0,
  unanswered_count integer not null default 0,
  total_marks integer not null default 0,
  obtained_marks integer not null default 0,
  percentage integer not null default 0,
  passed boolean not null default false,
  is_demo boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_submissions_trainee on public.assessment_submissions(trainee_id, status);
create index if not exists idx_submissions_assessment on public.assessment_submissions(assessment_id);

-- ---------------------------------------------------------------------------
-- 10. CERTIFICATES
-- ---------------------------------------------------------------------------
create table if not exists public.certificates (
  id uuid primary key default gen_random_uuid(),
  certificate_id text not null unique,
  trainee_id uuid not null references public.profiles(id) on delete cascade,
  course_id uuid not null references public.courses(id) on delete cascade,
  enrollment_id uuid references public.enrollments(id) on delete set null,
  trainee_name text not null,
  course_title text not null,
  trainer_name text default '',
  score_percentage integer not null default 0,
  grade text not null default 'Pass',
  issue_date timestamptz not null default now(),
  verification_code text not null,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  unique (trainee_id, course_id)
);

create index if not exists idx_certificates_cert_id on public.certificates(certificate_id);

-- ---------------------------------------------------------------------------
-- 11. FEEDBACK
-- ---------------------------------------------------------------------------
create table if not exists public.feedback (
  id uuid primary key default gen_random_uuid(),
  submitted_by uuid not null references public.profiles(id) on delete cascade,
  target_type text not null check (target_type in ('course', 'trainer', 'resource', 'lecture')),
  course_id uuid references public.courses(id) on delete set null,
  trainer_id uuid references public.profiles(id) on delete set null,
  resource_id uuid references public.learning_resources(id) on delete set null,
  rating integer not null check (rating between 1 and 5),
  review text not null,
  suggestions text default '',
  is_demo boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_feedback_course on public.feedback(course_id);
create index if not exists idx_feedback_submitted_by on public.feedback(submitted_by);

-- ---------------------------------------------------------------------------
-- 12. NOTIFICATIONS
-- ---------------------------------------------------------------------------
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  recipient_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  message text not null,
  category text not null default 'system' check (category in ('course','assessment','enrollment','result','certificate','announcement','resource','approval','system')),
  link text default '',
  is_read boolean not null default false,
  read_at timestamptz,
  is_demo boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_notifications_recipient on public.notifications(recipient_id, is_read, created_at desc);

-- ---------------------------------------------------------------------------
-- 13. ANNOUNCEMENTS
-- ---------------------------------------------------------------------------
create table if not exists public.announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  content text not null,
  category text not null default 'general' check (category in ('general','important','new_course','new_content','examination','schedule')),
  target_audience text not null default 'all' check (target_audience in ('all','trainee','trainer')),
  show_on_homepage boolean not null default true,
  priority text not null default 'normal' check (priority in ('normal','high','urgent')),
  published_by uuid references public.profiles(id) on delete set null,
  is_published boolean not null default true,
  expires_at timestamptz,
  is_demo boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_announcements_home on public.announcements(is_published, show_on_homepage, created_at desc);

-- ---------------------------------------------------------------------------
-- 14. ACHIEVEMENTS
-- ---------------------------------------------------------------------------
create table if not exists public.achievements (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null,
  trainee_id uuid references public.profiles(id) on delete set null,
  trainee_name text not null,
  category text not null default 'top_performer' check (category in ('top_performer','certification_milestone','training_excellence','success_story')),
  metric_label text default '',
  course_title text default '',
  is_approved boolean not null default true,
  show_on_homepage boolean not null default true,
  published_by uuid references public.profiles(id) on delete set null,
  achieved_at timestamptz not null default now(),
  is_demo boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_achievements_home on public.achievements(is_approved, show_on_homepage, achieved_at desc);

-- ---------------------------------------------------------------------------
-- 15. COMPETENCY MAPPINGS
-- ---------------------------------------------------------------------------
create table if not exists public.competency_mappings (
  id uuid primary key default gen_random_uuid(),
  subject text not null unique,
  description text default '',
  required_skills text[] not null default '{}',
  preferred_qualifications text[] not null default '{}',
  min_experience_years integer not null default 2 check (min_experience_years >= 0),
  relevant_certifications text[] not null default '{}',
  weights jsonb not null default '{"skills":40,"qualifications":25,"experience":20,"certifications":15}'::jsonb,
  created_by uuid references public.profiles(id) on delete set null,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- AUTO-PROFILE TRIGGER ON SUPABASE AUTH SIGNUP
-- Never assigns 'admin' from user_metadata; only allows 'trainee' or 'trainer'
-- ---------------------------------------------------------------------------
create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  requested_role text;
  safe_role text;
  profile_row_id uuid;
begin
  requested_role := lower(coalesce(new.raw_user_meta_data->>'role', 'trainee'));
  if requested_role = 'trainer' then
    safe_role := 'trainer';
  else
    safe_role := 'trainee';
  end if;

  insert into public.profiles (auth_user_id, full_name, email, phone, role, approval_status, is_active)
  values (
    new.id,
    coalesce(nullif(trim(new.raw_user_meta_data->>'full_name'), ''), split_part(new.email, '@', 1)),
    lower(new.email),
    coalesce(new.raw_user_meta_data->>'phone', ''),
    safe_role,
    'pending',
    true
  )
  on conflict (email) do update set
    auth_user_id = excluded.auth_user_id,
    updated_at = now()
  returning id into profile_row_id;

  if safe_role = 'trainer' then
    insert into public.trainer_profiles (user_id) values (profile_row_id) on conflict (user_id) do nothing;
  else
    insert into public.trainee_profiles (user_id) values (profile_row_id) on conflict (user_id) do nothing;
  end if;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_auth_user();

-- Prevent non-admin users from escalating their own role/approval status via profile UPDATE
create or replace function public.prevent_self_privilege_escalation()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  caller_is_admin boolean;
begin
  select exists (
    select 1 from public.profiles
    where auth_user_id = (select auth.uid()) and role = 'admin' and is_active = true
  ) into caller_is_admin;

  if not coalesce(caller_is_admin, false) and current_user in ('authenticated', 'anon') then
    if new.role is distinct from old.role
       or new.approval_status is distinct from old.approval_status
       or new.is_active is distinct from old.is_active then
      raise exception 'Only administrators may modify role, approval_status, or is_active.';
    end if;
  end if;
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists trg_prevent_self_escalation on public.profiles;
create trigger trg_prevent_self_escalation
  before update on public.profiles
  for each row execute function public.prevent_self_privilege_escalation();

-- Lock down trigger helper execution from public RPC
revoke execute on function public.handle_new_auth_user() from public, anon, authenticated;
revoke execute on function public.prevent_self_privilege_escalation() from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- EXPOSE TABLES & ENABLE ROW LEVEL SECURITY ON EVERY PUBLIC TABLE
-- ---------------------------------------------------------------------------
grant usage on schema public to anon, authenticated;
grant select on all tables in schema public to anon, authenticated;
grant insert, update, delete on all tables in schema public to authenticated;

alter table public.profiles enable row level security;
alter table public.trainee_profiles enable row level security;
alter table public.trainer_profiles enable row level security;
alter table public.courses enable row level security;
alter table public.enrollments enable row level security;
alter table public.learning_resources enable row level security;
alter table public.assessments enable row level security;
alter table public.questions enable row level security;
alter table public.assessment_submissions enable row level security;
alter table public.certificates enable row level security;
alter table public.feedback enable row level security;
alter table public.notifications enable row level security;
alter table public.announcements enable row level security;
alter table public.achievements enable row level security;
alter table public.competency_mappings enable row level security;

-- Helper functions in private schema (not publicly callable as RPC)
create schema if not exists private;
grant usage on schema private to authenticated;

create or replace function private.current_profile_id()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select id from public.profiles where auth_user_id = (select auth.uid()) limit 1;
$$;

create or replace function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where auth_user_id = (select auth.uid()) and role = 'admin' and is_active = true
  );
$$;

-- Public read policies (for homepage showcase & certificate verification)
create policy "public_read_published_courses" on public.courses for select to anon, authenticated
  using (status = 'published' or trainer_id = (select private.current_profile_id()) or (select private.is_admin()));

create policy "public_read_homepage_announcements" on public.announcements for select to anon, authenticated
  using (is_published = true or (select private.is_admin()));

create policy "public_read_approved_achievements" on public.achievements for select to anon, authenticated
  using (is_approved = true or (select private.is_admin()));

create policy "public_read_trainer_profiles" on public.trainer_profiles for select to anon, authenticated
  using (true);

create policy "public_read_trainer_directory_profiles" on public.profiles for select to anon, authenticated
  using (
    (role = 'trainer' and approval_status = 'approved' and is_active = true)
    or auth_user_id = (select auth.uid())
    or (select private.is_admin())
  );

create policy "public_read_published_resources" on public.learning_resources for select to anon, authenticated
  using (is_published = true or uploaded_by = (select private.current_profile_id()) or (select private.is_admin()));

create policy "public_verify_certificates" on public.certificates for select to anon, authenticated
  using (true);

create policy "public_read_competency_mappings" on public.competency_mappings for select to anon, authenticated
  using (true);

create policy "public_read_published_assessments" on public.assessments for select to anon, authenticated
  using (status = 'published' or created_by = (select private.current_profile_id()) or (select private.is_admin()));

create policy "public_read_questions" on public.questions for select to anon, authenticated
  using (exists (
    select 1 from public.assessments a
    where a.id = assessment_id and (a.status = 'published' or a.created_by = (select private.current_profile_id()) or (select private.is_admin()))
  ));

create policy "public_read_feedback" on public.feedback for select to anon, authenticated
  using (true);

-- Authenticated owner / admin write policies
create policy "owner_or_admin_update_profiles" on public.profiles for update to authenticated
  using (auth_user_id = (select auth.uid()) or (select private.is_admin()))
  with check (auth_user_id = (select auth.uid()) or (select private.is_admin()));

create policy "owner_or_admin_trainee_profiles_select" on public.trainee_profiles for select to authenticated
  using (user_id = (select private.current_profile_id()) or (select private.is_admin()));
create policy "owner_or_admin_trainee_profiles_write" on public.trainee_profiles for all to authenticated
  using (user_id = (select private.current_profile_id()) or (select private.is_admin()))
  with check (user_id = (select private.current_profile_id()) or (select private.is_admin()));

create policy "owner_or_admin_trainer_profiles_write" on public.trainer_profiles for all to authenticated
  using (user_id = (select private.current_profile_id()) or (select private.is_admin()))
  with check (user_id = (select private.current_profile_id()) or (select private.is_admin()));

create policy "trainer_or_admin_write_courses" on public.courses for insert to authenticated
  with check (trainer_id = (select private.current_profile_id()) or (select private.is_admin()));
create policy "trainer_or_admin_update_courses" on public.courses for update to authenticated
  using (trainer_id = (select private.current_profile_id()) or (select private.is_admin()))
  with check (trainer_id = (select private.current_profile_id()) or (select private.is_admin()));
create policy "trainer_or_admin_delete_courses" on public.courses for delete to authenticated
  using (trainer_id = (select private.current_profile_id()) or (select private.is_admin()));

create policy "read_enrollments" on public.enrollments for select to authenticated
  using (
    trainee_id = (select private.current_profile_id())
    or (select private.is_admin())
    or exists (select 1 from public.courses c where c.id = course_id and c.trainer_id = (select private.current_profile_id()))
  );
create policy "trainee_insert_enrollments" on public.enrollments for insert to authenticated
  with check (trainee_id = (select private.current_profile_id()) or (select private.is_admin()));
create policy "trainee_update_enrollments" on public.enrollments for update to authenticated
  using (trainee_id = (select private.current_profile_id()) or (select private.is_admin()))
  with check (trainee_id = (select private.current_profile_id()) or (select private.is_admin()));

create policy "trainer_or_admin_write_resources" on public.learning_resources for all to authenticated
  using (uploaded_by = (select private.current_profile_id()) or (select private.is_admin()))
  with check (uploaded_by = (select private.current_profile_id()) or (select private.is_admin()));

create policy "trainer_or_admin_write_assessments" on public.assessments for all to authenticated
  using (created_by = (select private.current_profile_id()) or (select private.is_admin()))
  with check (created_by = (select private.current_profile_id()) or (select private.is_admin()));

create policy "trainer_or_admin_write_questions" on public.questions for all to authenticated
  using ((select private.is_admin()) or exists (select 1 from public.assessments a where a.id = assessment_id and a.created_by = (select private.current_profile_id())))
  with check ((select private.is_admin()) or exists (select 1 from public.assessments a where a.id = assessment_id and a.created_by = (select private.current_profile_id())));

create policy "read_submissions" on public.assessment_submissions for select to authenticated
  using (
    trainee_id = (select private.current_profile_id())
    or (select private.is_admin())
    or exists (select 1 from public.courses c where c.id = course_id and c.trainer_id = (select private.current_profile_id()))
  );
create policy "trainee_write_submissions" on public.assessment_submissions for insert to authenticated
  with check (trainee_id = (select private.current_profile_id()) or (select private.is_admin()));
create policy "trainee_or_trainer_update_submissions" on public.assessment_submissions for update to authenticated
  using (
    trainee_id = (select private.current_profile_id())
    or (select private.is_admin())
    or exists (select 1 from public.courses c where c.id = course_id and c.trainer_id = (select private.current_profile_id()))
  )
  with check (
    trainee_id = (select private.current_profile_id())
    or (select private.is_admin())
    or exists (select 1 from public.courses c where c.id = course_id and c.trainer_id = (select private.current_profile_id()))
  );

create policy "trainee_or_admin_insert_certificates" on public.certificates for insert to authenticated
  with check (trainee_id = (select private.current_profile_id()) or (select private.is_admin()));

create policy "auth_insert_feedback" on public.feedback for insert to authenticated
  with check (submitted_by = (select private.current_profile_id()));

create policy "recipient_read_notifications" on public.notifications for select to authenticated
  using (recipient_id = (select private.current_profile_id()) or (select private.is_admin()));
create policy "recipient_update_notifications" on public.notifications for update to authenticated
  using (recipient_id = (select private.current_profile_id()) or (select private.is_admin()))
  with check (recipient_id = (select private.current_profile_id()) or (select private.is_admin()));
create policy "auth_insert_notifications" on public.notifications for insert to authenticated
  with check ((select private.is_admin()) or recipient_id = (select private.current_profile_id()));

create policy "admin_manage_announcements" on public.announcements for all to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

create policy "admin_manage_achievements" on public.achievements for all to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

create policy "admin_manage_competencies" on public.competency_mappings for all to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

-- Public storage bucket for course thumbnails, avatars, resumes, and resources
insert into storage.buckets (id, name, public)
values ('capacity-connect', 'capacity-connect', true)
on conflict (id) do nothing;

create policy "public_read_cc_bucket" on storage.objects for select to anon, authenticated
  using (bucket_id = 'capacity-connect');
create policy "auth_insert_cc_bucket" on storage.objects for insert to authenticated
  with check (bucket_id = 'capacity-connect');
create policy "auth_update_cc_bucket" on storage.objects for update to authenticated
  using (bucket_id = 'capacity-connect')
  with check (bucket_id = 'capacity-connect');
