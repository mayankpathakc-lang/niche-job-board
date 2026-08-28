-- ==============================================================================
-- Niche Job Board - Supabase Database Schema & Initial RLS Policies
-- ==============================================================================

-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- 1. Profiles Table (Automatically synced or created on signup)
create table if not exists profiles (
  id uuid references auth.users on delete cascade primary key,
  email text not null,
  full_name text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 2. Boards Table
create table if not exists boards (
  id uuid default gen_random_uuid() primary key,
  owner_id uuid references profiles(id) on delete cascade not null,
  slug text unique not null,
  name text not null,
  tagline text,
  about text,
  logo_url text,
  theme text default 'minimal' not null check (theme in ('minimal', 'playful', 'editorial')),
  primary_color text default '#2563eb' not null,
  culture_perks jsonb default '[]'::jsonb,
  social_links jsonb default '{"twitter": "", "linkedin": "", "website": "", "email": ""}'::jsonb,
  status text default 'draft' not null check (status in ('draft', 'published', 'suspended')),
  stripe_customer_id text,
  stripe_sub_id text,
  trial_ends_at timestamp with time zone,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 3. Job Postings Table
create table if not exists postings (
  id uuid default gen_random_uuid() primary key,
  board_id uuid references boards(id) on delete cascade not null,
  title text not null,
  role_type text not null check (role_type in ('Engineering', 'Design', 'Marketing', 'Sales', 'Operations', 'Product', 'Other')),
  commitment text not null check (commitment in ('Full-time', 'Part-time', 'Contract', 'Internship')),
  location_type text default 'Remote' not null check (location_type in ('Remote', 'Hybrid', 'Onsite')),
  location_text text,
  salary_range text,
  description_html text not null,
  custom_questions jsonb default '[]'::jsonb,
  status text default 'published' not null check (status in ('draft', 'published', 'closed')),
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 4. Applicants Table
create table if not exists applicants (
  id uuid default gen_random_uuid() primary key,
  posting_id uuid references postings(id) on delete cascade not null,
  board_id uuid references boards(id) on delete cascade not null,
  full_name text not null,
  email text not null,
  portfolio_url text,
  answers jsonb default '{}'::jsonb,
  stage text default 'new' not null check (stage in ('new', 'reviewing', 'interview', 'decided')),
  decision text check (decision in ('hired', 'rejected', null)),
  owner_notes text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- ==============================================================================
-- Row Level Security (RLS) Policies
-- ==============================================================================

alter table profiles enable row level security;
alter table boards enable row level security;
alter table postings enable row level security;
alter table applicants enable row level security;

-- Profiles: Users can view and update their own profile
create policy "Users can view own profile" on profiles
  for select using (auth.uid() = id);

create policy "Users can update own profile" on profiles
  for update using (auth.uid() = id);

create policy "Users can insert own profile" on profiles
  for insert with check (auth.uid() = id);

-- Boards:
-- Public can view published boards
create policy "Anyone can view published boards" on boards
  for select using (status = 'published' or auth.uid() = owner_id);

-- Owners have full CRUD on their boards
create policy "Owners can manage their boards" on boards
  for all using (auth.uid() = owner_id);

-- Postings:
-- Public can view published postings of published boards
create policy "Anyone can view published postings" on postings
  for select using (
    status = 'published' and
    exists (select 1 from boards where boards.id = postings.board_id and boards.status = 'published')
  );

-- Owners can manage postings of their boards
create policy "Owners can manage postings" on postings
  for all using (
    exists (select 1 from boards where boards.id = postings.board_id and boards.owner_id = auth.uid())
  );

-- Applicants:
-- Anyone (candidates) can submit applications
create policy "Anyone can insert applicants" on applicants
  for insert with check (true);

-- Owners can manage applicants for their boards
create policy "Owners can manage applicants" on applicants
  for all using (
    exists (select 1 from boards where boards.id = applicants.board_id and boards.owner_id = auth.uid())
  );

-- Storage bucket creation for board-logos (if storage schema exists)
insert into storage.buckets (id, name, public) 
values ('board-logos', 'board-logos', true)
on conflict (id) do nothing;

create policy "Public Access to board-logos"
  on storage.objects for select
  using ( bucket_id = 'board-logos' );

create policy "Authenticated users can upload logos"
  on storage.objects for insert
  with check ( bucket_id = 'board-logos' and auth.role() = 'authenticated' );

-- Automatic profile trigger on signup
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, new.email, new.raw_user_meta_data->>'full_name');
  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();
