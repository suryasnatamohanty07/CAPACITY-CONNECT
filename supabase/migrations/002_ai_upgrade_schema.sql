-- Capacity Connect v2 — AI, Roadmap, Sessions, Attendance, Portfolio, Gamification & Demand Analytics Schema
-- Extends the existing 15 tables cleanly without breaking any existing rows or policies.

alter table public.profiles
  add column if not exists preferred_language text not null default 'en' check (preferred_language in ('en', 'hi', 'or')),
  add column if not exists streak_days integer not null default 0,
  add column if not exists last_active_date date default current_date;

-- 1. Master Skills Catalog & Role Benchmarks
create table if not exists public.skills (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  category text not null default 'technical' check (category in ('technical', 'soft', 'domain')),
  description text default '',
  target_roles text[] not null default '{}',
  created_at timestamptz not null default now()
);

-- 2. Trainee Skills (self-reported + verified proficiency)
create table if not exists public.trainee_skills (
  id uuid primary key default gen_random_uuid(),
  trainee_id uuid not null references public.profiles(id) on delete cascade,
  skill_name text not null,
  category text not null default 'technical' check (category in ('technical', 'soft')),
  proficiency integer not null default 50 check (proficiency between 0 and 100),
  verified boolean not null default false,
  updated_at timestamptz not null default now(),
  unique (trainee_id, skill_name)
);
create index if not exists idx_trainee_skills_trainee on public.trainee_skills(trainee_id);

-- 3. Learning Roadmaps & Milestones
create table if not exists public.learning_roadmaps (
  id uuid primary key default gen_random_uuid(),
  trainee_id uuid not null references public.profiles(id) on delete cascade,
  target_role text not null,
  title text not null,
  summary text default '',
  generated_by text not null default 'template',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_roadmaps_trainee on public.learning_roadmaps(trainee_id);

create table if not exists public.roadmap_milestones (
  id uuid primary key default gen_random_uuid(),
  roadmap_id uuid not null references public.learning_roadmaps(id) on delete cascade,
  level text not null check (level in ('beginner', 'intermediate', 'advanced')),
  week_number integer not null default 1,
  title text not null,
  description text default '',
  recommended_course_id uuid references public.courses(id) on delete set null,
  is_completed boolean not null default false,
  completed_at timestamptz,
  sort_order integer not null default 0
);
create index if not exists idx_milestones_roadmap on public.roadmap_milestones(roadmap_id, sort_order);

-- 4. Training Sessions & Attendance (QR-enabled)
create table if not exists public.training_sessions (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  trainer_id uuid references public.profiles(id) on delete set null,
  title text not null,
  description text default '',
  session_date date not null,
  start_time text not null,
  end_time text not null,
  meeting_link text default '',
  room_name text default 'Virtual Room A',
  capacity integer not null default 40,
  qr_code_token text not null unique default encode(gen_random_bytes(8), 'hex'),
  status text not null default 'scheduled' check (status in ('scheduled', 'live', 'completed', 'cancelled')),
  created_at timestamptz not null default now()
);
create index if not exists idx_sessions_date on public.training_sessions(session_date, status);
create index if not exists idx_sessions_trainer on public.training_sessions(trainer_id);

create table if not exists public.attendance (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.training_sessions(id) on delete cascade,
  trainee_id uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'present' check (status in ('present', 'absent', 'late')),
  method text not null default 'qr' check (method in ('qr', 'manual')),
  notes text default '',
  marked_at timestamptz not null default now(),
  unique (session_id, trainee_id)
);
create index if not exists idx_attendance_session on public.attendance(session_id);
create index if not exists idx_attendance_trainee on public.attendance(trainee_id);

-- 5. Assignments & Submissions
create table if not exists public.assignments (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  created_by uuid references public.profiles(id) on delete set null,
  title text not null,
  instructions text default '',
  due_date timestamptz,
  max_score integer not null default 100,
  created_at timestamptz not null default now()
);

create table if not exists public.assignment_submissions (
  id uuid primary key default gen_random_uuid(),
  assignment_id uuid not null references public.assignments(id) on delete cascade,
  trainee_id uuid not null references public.profiles(id) on delete cascade,
  submission_text text default '',
  file_url text default '',
  score integer,
  feedback text default '',
  submitted_at timestamptz not null default now(),
  unique (assignment_id, trainee_id)
);

-- 6. Trainee Skill Portfolio Projects
create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  trainee_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  description text default '',
  tech_stack text[] not null default '{}',
  github_url text default '',
  live_url text default '',
  document_url text default '',
  is_public boolean not null default true,
  created_at timestamptz not null default now()
);
create index if not exists idx_projects_trainee on public.projects(trainee_id);

-- 7. Tamper-Resistant XP Ledger (Gamification)
create table if not exists public.user_xp (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  points integer not null check (points > 0 and points <= 500),
  reason text not null,
  source_type text not null default 'milestone',
  source_id text default '',
  awarded_at timestamptz not null default now()
);
create index if not exists idx_user_xp_user on public.user_xp(user_id);

-- 8. AI Conversations & Reports
create table if not exists public.ai_conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null,
  language text not null default 'en',
  created_at timestamptz not null default now()
);
create index if not exists idx_ai_conv_user on public.ai_conversations(user_id, created_at);

create table if not exists public.ai_reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete cascade,
  report_type text not null check (report_type in ('skill_gap', 'readiness', 'interview', 'demand_forecast', 'dropout_risk', 'course_draft', 'quiz_draft')),
  title text not null,
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- 9. Trainer Availability & Physical/Virtual Resources
create table if not exists public.trainer_availability (
  id uuid primary key default gen_random_uuid(),
  trainer_id uuid not null references public.profiles(id) on delete cascade,
  day_of_week text not null check (day_of_week in ('Mon','Tue','Wed','Thu','Fri','Sat','Sun')),
  start_time text not null,
  end_time text not null,
  is_available boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.resources (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  resource_type text not null default 'room' check (resource_type in ('room', 'lab', 'virtual_room', 'equipment')),
  capacity integer not null default 30,
  location text default 'Online',
  status text not null default 'available' check (status in ('available', 'occupied', 'maintenance')),
  notes text default '',
  created_at timestamptz not null default now()
);

-- 10. Pre/Post Training Score Snapshots for Effectiveness Analytics
create table if not exists public.course_reviews (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  reviewer_id uuid not null references public.profiles(id) on delete cascade,
  rating integer not null check (rating between 1 and 5),
  comment text not null,
  pre_score integer,
  post_score integer,
  created_at timestamptz not null default now()
);

-- 11. Course Discussions (Trainer-Trainee Communication)
create table if not exists public.discussions (
  id uuid primary key default gen_random_uuid(),
  course_id uuid references public.courses(id) on delete cascade,
  author_id uuid references public.profiles(id) on delete set null,
  author_name text not null,
  author_role text not null default 'trainee',
  message text not null,
  created_at timestamptz not null default now()
);
create index if not exists idx_discussions_course on public.discussions(course_id, created_at desc);

-- Grants & Enable RLS on every new table
grant select on public.skills, public.training_sessions, public.resources, public.projects,
  public.user_xp, public.discussions, public.course_reviews, public.trainer_availability,
  public.assignments, public.trainee_skills, public.learning_roadmaps, public.roadmap_milestones,
  public.attendance, public.assignment_submissions, public.ai_conversations, public.ai_reports
  to anon, authenticated;
grant insert, update, delete on public.skills, public.training_sessions, public.resources, public.projects,
  public.user_xp, public.discussions, public.course_reviews, public.trainer_availability,
  public.assignments, public.trainee_skills, public.learning_roadmaps, public.roadmap_milestones,
  public.attendance, public.assignment_submissions, public.ai_conversations, public.ai_reports
  to authenticated;

alter table public.skills enable row level security;
alter table public.trainee_skills enable row level security;
alter table public.learning_roadmaps enable row level security;
alter table public.roadmap_milestones enable row level security;
alter table public.training_sessions enable row level security;
alter table public.attendance enable row level security;
alter table public.assignments enable row level security;
alter table public.assignment_submissions enable row level security;
alter table public.projects enable row level security;
alter table public.user_xp enable row level security;
alter table public.ai_conversations enable row level security;
alter table public.ai_reports enable row level security;
alter table public.trainer_availability enable row level security;
alter table public.resources enable row level security;
alter table public.course_reviews enable row level security;
alter table public.discussions enable row level security;
