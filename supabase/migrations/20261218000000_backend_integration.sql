-- Backend integration: public content, private submissions, analytics and admin roles.
-- This migration is prepared only; it has not been applied.

create table if not exists public.enquiries (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  phone text,
  company text,
  service text not null,
  budget text not null,
  description text not null,
  status text not null default 'new',
  source text not null default 'website',
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint enquiries_name_check check (char_length(name) between 1 and 100),
  constraint enquiries_email_check check (char_length(email) between 3 and 254),
  constraint enquiries_phone_check check (phone is null or char_length(phone) <= 32),
  constraint enquiries_company_check check (company is null or char_length(company) <= 120),
  constraint enquiries_description_check check (char_length(description) between 20 and 4000),
  constraint enquiries_status_check check (status in ('new', 'contacted', 'qualified', 'closed', 'spam'))
);

create index if not exists enquiries_status_created_idx
  on public.enquiries(status, created_at desc);
create index if not exists enquiries_email_created_idx
  on public.enquiries(email, created_at desc);

create table if not exists public.project_requests (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  phone text,
  company text,
  service text not null,
  budget text,
  timeline text,
  description text not null,
  status text not null default 'new',
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint project_requests_name_check check (char_length(name) between 1 and 100),
  constraint project_requests_email_check check (char_length(email) between 3 and 254),
  constraint project_requests_description_check check (char_length(description) between 20 and 4000),
  constraint project_requests_status_check check (status in ('new', 'reviewing', 'approved', 'declined', 'closed'))
);

create index if not exists project_requests_status_created_idx
  on public.project_requests(status, created_at desc);

create table if not exists public.services (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  summary text not null,
  description text,
  items jsonb not null default '[]'::jsonb,
  sort_order integer not null default 0,
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists services_published_order_idx
  on public.services(is_published, sort_order);

create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  category text,
  summary text,
  brief text,
  artwork_type text,
  sort_order integer not null default 0,
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists projects_published_order_idx
  on public.projects(is_published, sort_order);

create table if not exists public.testimonials (
  id uuid primary key default gen_random_uuid(),
  quote text not null,
  author text,
  role text,
  company text,
  sort_order integer not null default 0,
  is_published boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.settings (
  key text primary key,
  value jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.analytics_events (
  id uuid primary key default gen_random_uuid(),
  event_name text not null,
  session_id text,
  path text,
  properties jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  constraint analytics_event_name_check check (char_length(event_name) between 1 and 80),
  constraint analytics_session_check check (session_id is null or char_length(session_id) <= 128),
  constraint analytics_path_check check (path is null or char_length(path) <= 2048)
);

create index if not exists analytics_events_name_created_idx
  on public.analytics_events(event_name, created_at desc);
create index if not exists analytics_events_created_idx
  on public.analytics_events(created_at desc);

create table if not exists public.admin_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null default 'editor',
  display_name text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint admin_profiles_role_check check (role in ('owner', 'admin', 'editor'))
);

alter table public.enquiries enable row level security;
alter table public.project_requests enable row level security;
alter table public.services enable row level security;
alter table public.projects enable row level security;
alter table public.testimonials enable row level security;
alter table public.settings enable row level security;
alter table public.analytics_events enable row level security;
alter table public.admin_profiles enable row level security;

revoke all on table public.enquiries from anon, authenticated;
revoke all on table public.project_requests from anon, authenticated;
revoke all on table public.analytics_events from anon, authenticated;
revoke all on table public.admin_profiles from anon, authenticated;

create policy "Published services are publicly readable"
  on public.services for select
  to anon, authenticated
  using (is_published = true);

create policy "Published projects are publicly readable"
  on public.projects for select
  to anon, authenticated
  using (is_published = true);

create policy "Published testimonials are publicly readable"
  on public.testimonials for select
  to anon, authenticated
  using (is_published = true);

create policy "Public settings are not browser-readable"
  on public.settings for select
  to anon, authenticated
  using (false);
