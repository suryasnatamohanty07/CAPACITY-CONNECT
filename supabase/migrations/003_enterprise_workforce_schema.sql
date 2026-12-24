-- Capacity Connect v3 — Enterprise Workforce Development, Heatmap, Mentor, RAG, Adaptive Learning, ROI & AI Command Centre
-- Reuses existing tables (`courses`, `profiles`, `trainer_profiles`, `trainee_profiles`, `enrollments`, `user_xp`, `course_reviews`, `resources`) without breaking anything.

-- 1. Organizational Departments & Department Skills (powers Skills Heatmap)
create table if not exists public.organizational_departments (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  head_name text default '',
  member_count integer not null default 12,
  description text default '',
  created_at timestamptz not null default now()
);

create table if not exists public.department_skills (
  id uuid primary key default gen_random_uuid(),
  department_id uuid not null references public.organizational_departments(id) on delete cascade,
  skill_name text not null,
  skill_category text not null default 'technical' check (skill_category in ('technical', 'soft')),
  current_proficiency integer check (current_proficiency is null or (current_proficiency between 0 and 100)),
  required_proficiency integer not null default 75 check (required_proficiency between 0 and 100),
  assessed_count integer not null default 0,
  updated_at timestamptz not null default now(),
  unique (department_id, skill_name)
);

-- 2. Mentor-Mentee Matching System
create table if not exists public.mentor_profiles (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null unique references public.profiles(id) on delete cascade,
  headline text default '',
  expertise text[] not null default '{}',
  experience_years integer not null default 3,
  languages text[] not null default array['English'],
  availability_summary text default 'Tue/Thu 15:00–17:00',
  rating numeric(3,2) not null default 4.80,
  max_mentees integer not null default 5,
  is_approved boolean not null default true,
  bio text default '',
  created_at timestamptz not null default now()
);

create table if not exists public.mentorship_requests (
  id uuid primary key default gen_random_uuid(),
  mentor_id uuid not null references public.mentor_profiles(id) on delete cascade,
  mentee_id uuid not null references public.profiles(id) on delete cascade,
  learning_goals text not null,
  match_score integer default 0,
  match_reason text default '',
  status text not null default 'pending' check (status in ('pending', 'accepted', 'rejected', 'completed')),
  created_at timestamptz not null default now()
);

create table if not exists public.mentorship_sessions (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.mentorship_requests(id) on delete cascade,
  session_date date not null,
  time_slot text not null,
  notes text default '',
  status text not null default 'scheduled' check (status in ('scheduled', 'completed', 'cancelled')),
  created_at timestamptz not null default now()
);

create table if not exists public.mentorship_feedback (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.mentorship_requests(id) on delete cascade,
  submitted_by uuid references public.profiles(id) on delete set null,
  rating integer not null check (rating between 1 and 5),
  comment text default '',
  created_at timestamptz not null default now()
);

-- 3. AI Knowledge Repository & RAG Chunks
create table if not exists public.knowledge_documents (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references public.profiles(id) on delete set null,
  title text not null,
  file_name text default '',
  file_type text not null default 'txt' check (file_type in ('pdf', 'docx', 'pptx', 'txt')),
  folder text default 'General',
  subject text default 'General',
  file_url text default '',
  raw_text text default '',
  summary text default '',
  key_concepts text[] not null default '{}',
  flashcards jsonb not null default '[]'::jsonb,
  version integer not null default 1,
  is_public boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.document_chunks (
  id uuid primary key default gen_random_uuid(),
  document_id uuid not null references public.knowledge_documents(id) on delete cascade,
  chunk_index integer not null,
  section_ref text default 'Section 1',
  content text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.document_conversations (
  id uuid primary key default gen_random_uuid(),
  document_id uuid not null references public.knowledge_documents(id) on delete cascade,
  user_id uuid references public.profiles(id) on delete set null,
  question text not null,
  answer text not null,
  citations jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

-- 4. Adaptive Learning Engine
create table if not exists public.adaptive_learning_progress (
  id uuid primary key default gen_random_uuid(),
  trainee_id uuid not null references public.profiles(id) on delete cascade,
  topic text not null,
  current_level text not null default 'beginner' check (current_level in ('beginner', 'intermediate', 'advanced')),
  proficiency integer not null default 50 check (proficiency between 0 and 100),
  attempts_count integer not null default 0,
  correct_count integer not null default 0,
  updated_at timestamptz not null default now(),
  unique (trainee_id, topic)
);

create table if not exists public.adaptive_quiz_attempts (
  id uuid primary key default gen_random_uuid(),
  trainee_id uuid references public.profiles(id) on delete cascade,
  topic text not null,
  question_text text not null,
  difficulty text not null,
  is_correct boolean not null,
  next_difficulty text not null,
  created_at timestamptz not null default now()
);

-- 5. Marketplace metadata additions on existing `courses` table (avoids duplicate course catalog!)
alter table public.courses
  add column if not exists prerequisites text[] not null default '{}',
  add column if not exists max_capacity integer not null default 50,
  add column if not exists avg_rating numeric(3,2) not null default 4.70,
  add column if not exists approval_note text default '';

-- 6. Training ROI Analytics (strictly separates verified vs estimated monetary benefits)
create table if not exists public.training_costs (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  trainer_expense numeric(12,2) not null default 0,
  material_expense numeric(12,2) not null default 0,
  infrastructure_expense numeric(12,2) not null default 0,
  other_expense numeric(12,2) not null default 0,
  trainee_count integer not null default 1 check (trainee_count >= 1),
  pre_avg_score numeric(5,2) not null default 0,
  post_avg_score numeric(5,2) not null default 0,
  currency text not null default 'USD',
  updated_at timestamptz not null default now(),
  unique (course_id)
);

create table if not exists public.training_benefits (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  benefit_label text not null,
  amount numeric(12,2) not null default 0,
  benefit_type text not null default 'estimated' check (benefit_type in ('verified', 'estimated')),
  notes text default '',
  created_at timestamptz not null default now()
);

-- 7. Practical Skill Challenges
create table if not exists public.practical_challenges (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null,
  challenge_type text not null default 'case_study' check (challenge_type in ('coding', 'case_study', 'problem_solving')),
  difficulty text not null default 'Intermediate' check (difficulty in ('Beginner', 'Intermediate', 'Advanced')),
  skill_tag text not null default 'General',
  xp_reward integer not null default 150,
  deadline date,
  created_at timestamptz not null default now()
);

create table if not exists public.challenge_submissions (
  id uuid primary key default gen_random_uuid(),
  challenge_id uuid not null references public.practical_challenges(id) on delete cascade,
  trainee_id uuid references public.profiles(id) on delete cascade,
  submission_url text default '',
  solution_notes text not null,
  status text not null default 'submitted' check (status in ('submitted', 'reviewed', 'approved')),
  score integer,
  created_at timestamptz not null default now()
);

-- 8. Real-time Collaborative Study Groups
create table if not exists public.study_groups (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  topic text not null,
  description text default '',
  member_count integer not null default 1,
  created_at timestamptz not null default now()
);

create table if not exists public.group_messages (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.study_groups(id) on delete cascade,
  author_name text not null,
  author_role text not null default 'trainee',
  message text not null,
  created_at timestamptz not null default now()
);

-- 9. AI Command Centre History
create table if not exists public.ai_command_history (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid references public.profiles(id) on delete set null,
  command_text text not null,
  intent text not null,
  summary text not null,
  created_at timestamptz not null default now()
);
