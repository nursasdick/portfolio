-- =============================================================================
-- Portfolio database: EVERYTHING in one file (tables, security rules (RLS),
-- storage buckets, and starting content).
--
-- BEFORE RUNNING: replace CHANGE-ME@example.com (in the 2 insert lines below) with
-- his email. Only that account can log in to /admin, and
-- contact-form messages are sent there.
--
-- HOW TO RUN: Supabase dashboard > SQL Editor > New query > paste this whole
-- file > Run. Run it ONCE, on a fresh project.
-- =============================================================================

-- #############################################################################
-- 0001_initial_schema.sql
-- #############################################################################

-- =============================================================================
-- Portfolio database: tables, security rules (RLS), and storage buckets.
--
--
-- =============================================================================


-- -----------------------------------------------------------------------------
-- 1. Admin check
-- The "private" schema is not reachable through the public API, so visitors
-- can't read or change the admin email.
-- -----------------------------------------------------------------------------
create schema if not exists private;

create table private.admin (
  email text primary key
);

-- admin email: CHANGE THIS to his email before running (the one he logs in to /admin with)
insert into private.admin (email) values ('CHANGE-ME@example.com');

-- True when the logged-in user's email is the admin email.
-- "security definer" lets it read private.admin on the visitor's behalf.
create function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from private.admin a
    where lower(a.email) = lower(auth.jwt() ->> 'email')
  );
$$;

grant usage on schema private to anon, authenticated;
grant execute on function private.is_admin() to anon, authenticated;

-- Keeps updated_at current on every edit.
create function private.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;


-- -----------------------------------------------------------------------------
-- 2. Tables
-- status is one of: active (shown), coming_soon (shown with a badge),
-- hidden (only visible in the admin panel).
-- -----------------------------------------------------------------------------

create table public.focus_profiles (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'), -- e.g. technical-va
  label text not null,
  headline text not null default '',
  pitch text not null default '',
  resume_url text,
  highlighted_category_ids uuid[] not null default '{}', -- shown first, in this order
  section_order jsonb not null
    default '["about","services","experience","projects","skills","testimonials","contact"]'
    check (jsonb_typeof(section_order) = 'array'),
  status text not null default 'active' check (status in ('active', 'coming_soon', 'hidden')),
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Exactly one row (id is always 1).
create table public.site_settings (
  id integer primary key default 1 check (id = 1),
  name text not null default '',
  photo_url text,
  email text not null default '',
  about text not null default '',
  social_links jsonb not null default '[]' check (jsonb_typeof(social_links) = 'array'), -- [{ "label": "LinkedIn", "url": "https://..." }]
  availability_text text not null default '',
  reply_time_text text not null default '',
  default_profile_id uuid references public.focus_profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.service_categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  description text not null default '',
  icon text not null default 'Sparkles', -- a name from components/public/icon.tsx
  status text not null default 'active' check (status in ('active', 'coming_soon', 'hidden')),
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.services (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references public.service_categories (id) on delete cascade,
  title text not null,
  description text not null default '',
  icon text not null default 'Sparkles',
  status text not null default 'active' check (status in ('active', 'coming_soon', 'hidden')),
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.projects (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title text not null,
  summary text not null default '',
  content text not null default '', -- markdown
  tech_stack text[] not null default '{}',
  cover_image text,
  gallery text[] not null default '{}',
  github_url text,
  demo_url text,
  featured boolean not null default false,
  status text not null default 'active' check (status in ('active', 'coming_soon', 'hidden')),
  show_for uuid[] not null default '{}', -- profile IDs; empty = every profile
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.experience (
  id uuid primary key default gen_random_uuid(),
  role text not null,
  organization text not null,
  start_date date not null,
  end_date date, -- empty = present
  description text not null default '',
  category text not null default 'va' check (category in ('va', 'engineering', 'business')),
  status text not null default 'active' check (status in ('active', 'coming_soon', 'hidden')),
  show_for uuid[] not null default '{}',
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (end_date is null or end_date >= start_date)
);

create table public.skills (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  skill_group text not null check (skill_group in ('admin', 'technical')),
  status text not null default 'active' check (status in ('active', 'coming_soon', 'hidden')),
  show_for uuid[] not null default '{}',
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.testimonials (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  role text not null default '',
  quote text not null,
  status text not null default 'active' check (status in ('active', 'coming_soon', 'hidden')),
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Contact form inbox. Length limits match lib/validation.ts.
create table public.messages (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 100),
  email text not null check (char_length(email) <= 254 and email like '%_@_%._%'),
  message text not null check (char_length(message) between 10 and 3000),
  profile_slug text check (char_length(profile_slug) <= 100), -- which profile page they came from
  ip_hash text, -- scrambled visitor IP, only used for rate limiting
  is_read boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index messages_created_at_idx on public.messages (created_at desc);
create index messages_ip_hash_idx on public.messages (ip_hash, created_at);

-- updated_at triggers for every table
do $$
declare
  t text;
begin
  foreach t in array array[
    'focus_profiles', 'site_settings', 'service_categories', 'services',
    'projects', 'experience', 'skills', 'testimonials', 'messages'
  ] loop
    execute format(
      'create trigger set_updated_at before update on public.%I
       for each row execute function private.set_updated_at()', t);
  end loop;
end;
$$;


-- -----------------------------------------------------------------------------
-- 3. Contact form spam protection (rate limit)
-- Runs before every new message. Limits: 3 messages per visitor per
-- 10 minutes, and 30 messages per hour in total.
-- -----------------------------------------------------------------------------
create function private.limit_messages()
returns trigger
language plpgsql
security definer -- needs to count messages, which visitors can't read
set search_path = ''
as $$
begin
  if new.ip_hash is not null and (
    select count(*) from public.messages
    where ip_hash = new.ip_hash and created_at > now() - interval '10 minutes'
  ) >= 3 then
    raise exception 'rate_limited';
  end if;

  if (
    select count(*) from public.messages
    where created_at > now() - interval '1 hour'
  ) >= 30 then
    raise exception 'rate_limited';
  end if;

  -- Visitors can't pre-mark a message as read or fake its date
  new.is_read := false;
  new.created_at := now();
  return new;
end;
$$;

create trigger limit_messages before insert on public.messages
  for each row execute function private.limit_messages();


-- -----------------------------------------------------------------------------
-- 4. Row Level Security
-- Visitors: read anything not hidden, and send messages. Nothing else.
-- Admin: everything.
-- -----------------------------------------------------------------------------

-- Table permissions (RLS below decides which ROWS each person can touch)
revoke all on all tables in schema public from anon, authenticated;
grant select on
  public.focus_profiles, public.site_settings, public.service_categories, public.services,
  public.projects, public.experience, public.skills, public.testimonials
  to anon, authenticated;
grant insert, update, delete on
  public.focus_profiles, public.site_settings, public.service_categories, public.services,
  public.projects, public.experience, public.skills, public.testimonials
  to authenticated;
grant insert on public.messages to anon, authenticated;
grant select, update, delete on public.messages to authenticated;

-- The 7 tables with a status column all get the same four rules
do $$
declare
  t text;
begin
  foreach t in array array[
    'focus_profiles', 'service_categories', 'services',
    'projects', 'experience', 'skills', 'testimonials'
  ] loop
    execute format('alter table public.%I enable row level security', t);

    execute format(
      'create policy "Visitors see non-hidden rows; admin sees all" on public.%I
       for select to anon, authenticated
       using (status <> ''hidden'' or (select private.is_admin()))', t);

    execute format(
      'create policy "Admin can insert" on public.%I
       for insert to authenticated
       with check ((select private.is_admin()))', t);

    execute format(
      'create policy "Admin can update" on public.%I
       for update to authenticated
       using ((select private.is_admin()))
       with check ((select private.is_admin()))', t);

    execute format(
      'create policy "Admin can delete" on public.%I
       for delete to authenticated
       using ((select private.is_admin()))', t);
  end loop;
end;
$$;

-- Site settings: everyone can read, only admin can change
alter table public.site_settings enable row level security;

create policy "Everyone can read settings" on public.site_settings
  for select to anon, authenticated using (true);

create policy "Admin can insert settings" on public.site_settings
  for insert to authenticated with check ((select private.is_admin()));

create policy "Admin can update settings" on public.site_settings
  for update to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

-- Messages: anyone can send, only admin can read, mark read, or delete
alter table public.messages enable row level security;

create policy "Anyone can send a message" on public.messages
  for insert to anon, authenticated with check (true);

create policy "Admin can read messages" on public.messages
  for select to authenticated using ((select private.is_admin()));

create policy "Admin can update messages" on public.messages
  for update to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

create policy "Admin can delete messages" on public.messages
  for delete to authenticated using ((select private.is_admin()));


-- -----------------------------------------------------------------------------
-- 5. Storage buckets
-- Public buckets: anyone with a file's link can view it. Only the admin can
-- upload, replace, or delete. Visitors can't list what's in a bucket.
-- -----------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('images', 'images', true, 5242880, -- 5 MB
    array['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/gif']),
  ('resumes', 'resumes', true, 10485760, -- 10 MB
    array['application/pdf'])
on conflict (id) do nothing;

create policy "Admin can see files" on storage.objects
  for select to authenticated
  using (bucket_id in ('images', 'resumes') and (select private.is_admin()));

create policy "Admin can upload files" on storage.objects
  for insert to authenticated
  with check (bucket_id in ('images', 'resumes') and (select private.is_admin()));

create policy "Admin can replace files" on storage.objects
  for update to authenticated
  using (bucket_id in ('images', 'resumes') and (select private.is_admin()))
  with check (bucket_id in ('images', 'resumes') and (select private.is_admin()));

create policy "Admin can delete files" on storage.objects
  for delete to authenticated
  using (bucket_id in ('images', 'resumes') and (select private.is_admin()));


-- #############################################################################
-- 0002_certificates.sql
-- #############################################################################

-- =============================================================================
-- Certifications section.
--
-- =============================================================================

create table public.certificates (
  id uuid primary key default gen_random_uuid(),
  title text not null,                -- e.g. Google IT Support Professional Certificate
  issuer text not null default '',    -- e.g. Coursera, TESDA
  credential_id text,                 -- the ID printed on the certificate
  issue_date date,
  expiry_date date,                   -- empty = no expiration
  credential_url text,                -- online "verify" page, if the issuer has one
  image_url text,                     -- watermarked preview (the original is never uploaded)
  status text not null default 'active' check (status in ('active', 'coming_soon', 'hidden')),
  show_for uuid[] not null default '{}', -- profile IDs; empty = every profile
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (expiry_date is null or issue_date is null or expiry_date >= issue_date)
);

create trigger set_updated_at before update on public.certificates
  for each row execute function private.set_updated_at();

-- Same rules as the other content tables: visitors read non-hidden rows,
-- only the admin can change anything.
grant select on public.certificates to anon, authenticated;
grant insert, update, delete on public.certificates to authenticated;

alter table public.certificates enable row level security;

create policy "Visitors see non-hidden rows; admin sees all" on public.certificates
  for select to anon, authenticated
  using (status <> 'hidden' or (select private.is_admin()));

create policy "Admin can insert" on public.certificates
  for insert to authenticated with check ((select private.is_admin()));

create policy "Admin can update" on public.certificates
  for update to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

create policy "Admin can delete" on public.certificates
  for delete to authenticated using ((select private.is_admin()));

-- Add the new section to every profile's homepage order (just before Contact),
-- and to the default for profiles created later.
update public.focus_profiles p
set section_order = (
  select jsonb_agg(item order by position)
  from (
    select value as item, ordinality::numeric as position
    from jsonb_array_elements(p.section_order) with ordinality
    union all
    select '"certifications"'::jsonb,
      coalesce(
        (select ordinality from jsonb_array_elements(p.section_order) with ordinality
         where value = '"contact"'),
        1000
      ) - 0.5
  ) as items
)
where not (p.section_order ? 'certifications');

alter table public.focus_profiles alter column section_order
  set default '["about","services","experience","projects","skills","certifications","testimonials","contact"]';


-- #############################################################################
-- 0003_hiring_links_and_resume_stats.sql
-- #############################################################################

-- =============================================================================
-- Hiring links (booking, Upwork, OnlineJobs.ph) and résumé download counting.
--
-- =============================================================================

-- 1. New site-wide links, edited in Admin > Site settings
alter table public.site_settings
  add column booking_url text,      -- e.g. Calendly: shows a "Book a call" button
  add column upwork_url text,       -- shows a "Hire me on Upwork" button
  add column onlinejobs_url text;   -- shows a "Hire me on OnlineJobs.ph" button

-- 2. One row per résumé download, so the dashboard can show which
--    profile's résumé gets downloaded. No visitor details are stored.
create table public.resume_downloads (
  id uuid primary key default gen_random_uuid(),
  profile_slug text not null check (char_length(profile_slug) <= 100),
  created_at timestamptz not null default now()
);

create index resume_downloads_created_at_idx on public.resume_downloads (created_at desc);

grant insert on public.resume_downloads to anon, authenticated;
grant select, delete on public.resume_downloads to authenticated;

alter table public.resume_downloads enable row level security;

-- Anyone can record a download; only the admin can read the counts.
create policy "Anyone can record a download" on public.resume_downloads
  for insert to anon, authenticated with check (true);

create policy "Admin can read downloads" on public.resume_downloads
  for select to authenticated using ((select private.is_admin()));

create policy "Admin can delete downloads" on public.resume_downloads
  for delete to authenticated using ((select private.is_admin()));


-- #############################################################################
-- 0004_hiring_platforms_list.sql
-- #############################################################################

-- =============================================================================
-- Hiring platforms as a list (Upwork, OnlineJobs.ph, VirtualStaff.ph, ...),
-- so you can add as many as you like in Admin > Site settings.
--
-- =============================================================================

alter table public.site_settings
  add column hiring_platforms jsonb not null default '[]'
    check (jsonb_typeof(hiring_platforms) = 'array'); -- [{ "label": "Upwork", "url": "https://..." }]

-- Move the Upwork and OnlineJobs.ph links you already saved into the new list
update public.site_settings
set hiring_platforms = coalesce(
  (
    select jsonb_agg(jsonb_build_object('label', label, 'url', url) order by position)
    from (values
      ('Upwork', upwork_url, 1),
      ('OnlineJobs.ph', onlinejobs_url, 2)
    ) as old_links (label, url, position)
    where url is not null and url <> ''
  ),
  '[]'
)
where id = 1;

-- The old single-platform columns are no longer used by the site.
-- They're kept (not deleted) so nothing breaks while the new code deploys.
comment on column public.site_settings.upwork_url is 'Replaced by hiring_platforms (0004)';
comment on column public.site_settings.onlinejobs_url is 'Replaced by hiring_platforms (0004)';


-- #############################################################################
-- 0005_skill_logos.sql
-- #############################################################################

-- =============================================================================
-- Logos for skills and tools (shown as logo tiles in "Tools I use").
--
-- =============================================================================

alter table public.skills
  -- A logo from the built-in library (Simple Icons), e.g. 'gmail' or 'python'.
  -- Empty = match automatically by the skill's name; 'none' = never show a logo.
  add column icon text check (icon is null or icon ~ '^[a-z0-9]+$'),
  -- An uploaded logo image, for tools the library doesn't have (e.g. Canva).
  -- Takes priority over `icon`.
  add column logo_url text;


-- #############################################################################
-- 0006_experience_proof.sql
-- #############################################################################

-- =============================================================================
-- Proof images on work experience entries (e.g. a delivery-partner
-- certificate), shown as a view-only "View proof" button on the timeline.
--
-- =============================================================================

alter table public.experience
  -- Watermarked preview images (the originals are never uploaded), in display order
  add column proof_images text[] not null default '{}';


-- #############################################################################
-- 0007_experience_proof_captions.sql
-- #############################################################################

-- =============================================================================
-- Captions for experience proof images: each proof item is now an image plus
-- an optional caption, e.g. [{ "url": "https://...", "caption": "I built this sheet" }].
--
-- =============================================================================

alter table public.experience
  add column proof jsonb not null default '[]' check (jsonb_typeof(proof) = 'array');

-- Copy any proof images saved before this change (without captions)
update public.experience
set proof = (
  select coalesce(jsonb_agg(jsonb_build_object('url', url, 'caption', '') order by position), '[]')
  from unnest(proof_images) with ordinality as images (url, position)
)
where cardinality(proof_images) > 0;

-- The old column is no longer used by the site; kept so nothing breaks mid-update.
comment on column public.experience.proof_images is 'Replaced by proof (0007)';


-- #############################################################################
-- 0008_testimonial_requests.sql
-- #############################################################################

-- =============================================================================
-- Testimonial request links: send someone a private, single-use link; they
-- fill in a form; the testimonial arrives in the admin as Hidden for review.
--
-- =============================================================================

create table public.testimonial_requests (
  id uuid primary key default gen_random_uuid(),
  token text not null unique check (char_length(token) >= 20), -- the secret part of the link
  name text not null check (char_length(name) between 1 and 100), -- who it was sent to
  created_at timestamptz not null default now(),
  used_at timestamptz, -- set when the form is submitted (each link works once)
  testimonial_id uuid references public.testimonials (id) on delete set null
);

-- Only the admin can see or manage the links directly
grant select, insert, update, delete on public.testimonial_requests to authenticated;
alter table public.testimonial_requests enable row level security;

create policy "Admin manages testimonial requests" on public.testimonial_requests
  for all to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

-- Visitors never touch the table. These two functions are the only way in,
-- and they only work with a valid, unused link.

-- Who a link was sent to (to greet them on the form), or nothing if the link
-- is unknown or already used.
create function public.get_testimonial_request(p_token text)
returns table (name text)
language sql
stable
security definer
set search_path = ''
as $$
  select r.name from public.testimonial_requests r
  where r.token = p_token and r.used_at is null;
$$;

-- Saves the testimonial as Hidden (you review it before it shows), and uses up the link.
create function public.submit_testimonial(p_token text, p_name text, p_role text, p_quote text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  request_id uuid;
  new_id uuid;
begin
  if char_length(trim(p_name)) not between 1 and 100
     or char_length(trim(coalesce(p_role, ''))) > 120
     or char_length(trim(p_quote)) not between 20 and 1500 then
    raise exception 'invalid_input';
  end if;

  -- "for update" stops the same link being submitted twice at once
  select id into request_id from public.testimonial_requests
  where token = p_token and used_at is null
  for update;
  if request_id is null then
    raise exception 'invalid_link';
  end if;

  insert into public.testimonials (name, role, quote, status, sort_order)
  values (
    trim(p_name),
    trim(coalesce(p_role, '')),
    trim(p_quote),
    'hidden',
    (select coalesce(max(sort_order), 0) + 1 from public.testimonials)
  )
  returning id into new_id;

  update public.testimonial_requests
  set used_at = now(), testimonial_id = new_id
  where id = request_id;

  return new_id;
end;
$$;

revoke all on function public.get_testimonial_request(text) from public;
revoke all on function public.submit_testimonial(text, text, text, text) from public;
grant execute on function public.get_testimonial_request(text) to anon, authenticated;
grant execute on function public.submit_testimonial(text, text, text, text) to anon, authenticated;


-- #############################################################################
-- 0009_faq_availability_2fa.sql
-- #############################################################################

-- =============================================================================
-- FAQ section, availability status, and two-step login (2FA) for the admin.
--
-- =============================================================================


-- 1. FAQ: questions and answers shown as an expandable list
create table public.faqs (
  id uuid primary key default gen_random_uuid(),
  question text not null check (char_length(question) between 1 and 200),
  answer text not null check (char_length(answer) between 1 and 2000),
  status text not null default 'active' check (status in ('active', 'coming_soon', 'hidden')),
  show_for uuid[] not null default '{}', -- profile IDs; empty = every profile
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger set_updated_at before update on public.faqs
  for each row execute function private.set_updated_at();

grant select on public.faqs to anon, authenticated;
grant insert, update, delete on public.faqs to authenticated;
alter table public.faqs enable row level security;

create policy "Visitors see non-hidden rows; admin sees all" on public.faqs
  for select to anon, authenticated
  using (status <> 'hidden' or (select private.is_admin()));
create policy "Admin can insert" on public.faqs
  for insert to authenticated with check ((select private.is_admin()));
create policy "Admin can update" on public.faqs
  for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "Admin can delete" on public.faqs
  for delete to authenticated using ((select private.is_admin()));


-- 2. Availability status: colors the badge above your headline
alter table public.site_settings
  add column availability_status text not null default 'available'
    check (availability_status in ('available', 'limited', 'booked'));


-- 3. Two-step login: once you turn on 2FA in Admin > Security, the database
--    only accepts admin changes from a session that also passed the 6-digit
--    code (Supabase marks those sessions "aal2"). A stolen password alone
--    can't change anything.
create or replace function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from private.admin a
    where lower(a.email) = lower(auth.jwt() ->> 'email')
  )
  and (
    -- passed the 2FA code in this session...
    coalesce(auth.jwt() ->> 'aal', '') = 'aal2'
    -- ...or 2FA isn't turned on for this account
    or not exists (
      select 1 from auth.mfa_factors f
      where f.user_id = auth.uid() and f.status = 'verified'
    )
  );
$$;


-- #############################################################################
-- 0010_work_samples.sql
-- #############################################################################

-- =============================================================================
-- Sample Work: examples of your work, each with a main description and any
-- number of photos / PDFs, every one with its own description. Each sample
-- gets its own page at /samples/<slug>.
--
-- =============================================================================

create table public.work_samples (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'), -- e.g. email-templates
  title text not null,
  summary text not null default '',      -- one sentence for the card
  description text not null default '',  -- main description (markdown)
  tools text[] not null default '{}',    -- e.g. {Google Sheets, Canva}
  -- The photos and PDFs, in display order:
  -- [{ "url": "https://...", "kind": "image" | "pdf", "name": "file name", "caption": "..." }]
  -- Photos live in the "images" bucket, PDFs in the "resumes" bucket (both under samples/).
  items jsonb not null default '[]' check (jsonb_typeof(items) = 'array'),
  status text not null default 'active' check (status in ('active', 'coming_soon', 'hidden')),
  show_for uuid[] not null default '{}', -- profile IDs; empty = every profile
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger set_updated_at before update on public.work_samples
  for each row execute function private.set_updated_at();

-- Same rules as the other content tables: visitors read non-hidden rows,
-- only the admin can change anything.
grant select on public.work_samples to anon, authenticated;
grant insert, update, delete on public.work_samples to authenticated;
alter table public.work_samples enable row level security;

create policy "Visitors see non-hidden rows; admin sees all" on public.work_samples
  for select to anon, authenticated
  using (status <> 'hidden' or (select private.is_admin()));
create policy "Admin can insert" on public.work_samples
  for insert to authenticated with check ((select private.is_admin()));
create policy "Admin can update" on public.work_samples
  for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "Admin can delete" on public.work_samples
  for delete to authenticated using ((select private.is_admin()));

-- Add the new section to every profile's homepage order, right after
-- Experience (or before Contact if a profile has no Experience).
update public.focus_profiles p
set section_order = (
  select jsonb_agg(item order by position)
  from (
    select value as item, ordinality::numeric as position
    from jsonb_array_elements(p.section_order) with ordinality
    union all
    select '"samples"'::jsonb,
      coalesce(
        (select ordinality + 0.5 from jsonb_array_elements(p.section_order) with ordinality
         where value = '"experience"'),
        (select ordinality - 0.5 from jsonb_array_elements(p.section_order) with ordinality
         where value = '"contact"'),
        1000
      )
  ) as items
)
where not (p.section_order ? 'samples');

alter table public.focus_profiles alter column section_order
  set default '["about","services","experience","samples","projects","skills","certifications","testimonials","faq","contact"]';


-- #############################################################################
-- 0011_sample_results.sql
-- #############################################################################

-- =============================================================================
-- A one-line result for each work sample (e.g. "Cut reporting from 3 hours to
-- 20 minutes"), shown first on the sample card and page.
--
-- =============================================================================

alter table public.work_samples
  add column result text not null default '' check (char_length(result) <= 160);


-- #############################################################################
-- 0012_education.sql
-- #############################################################################

-- =============================================================================
-- Education: schools, strands, and degrees (e.g. Senior High School, ABM strand;
-- BS Computer Engineering), shown as their own homepage section.
--
-- =============================================================================

create table public.education (
  id uuid primary key default gen_random_uuid(),
  school text not null check (char_length(school) between 1 and 150),
  program text not null check (char_length(program) between 1 and 150), -- e.g. "Senior High School · ABM Strand"
  location text not null default '' check (char_length(location) <= 100),
  start_year integer check (start_year between 1950 and 2100),
  end_year integer check (end_year between 1950 and 2100), -- graduation year, or the expected one
  in_progress boolean not null default false, -- still studying: end_year shows as "Expected"
  details text not null default '' check (char_length(details) <= 1000), -- honors, focus, thesis
  status text not null default 'active' check (status in ('active', 'coming_soon', 'hidden')),
  show_for uuid[] not null default '{}', -- profile IDs; empty = every profile
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (end_year is null or start_year is null or end_year >= start_year)
);

create trigger set_updated_at before update on public.education
  for each row execute function private.set_updated_at();

-- Same rules as the other content tables: visitors read non-hidden rows,
-- only the admin can change anything.
grant select on public.education to anon, authenticated;
grant insert, update, delete on public.education to authenticated;
alter table public.education enable row level security;

create policy "Visitors see non-hidden rows; admin sees all" on public.education
  for select to anon, authenticated
  using (status <> 'hidden' or (select private.is_admin()));
create policy "Admin can insert" on public.education
  for insert to authenticated with check ((select private.is_admin()));
create policy "Admin can update" on public.education
  for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "Admin can delete" on public.education
  for delete to authenticated using ((select private.is_admin()));

-- Add the new section to every profile's homepage order, right before
-- Certifications (or before Contact if a profile has no Certifications).
update public.focus_profiles p
set section_order = (
  select jsonb_agg(item order by position)
  from (
    select value as item, ordinality::numeric as position
    from jsonb_array_elements(p.section_order) with ordinality
    union all
    select '"education"'::jsonb,
      coalesce(
        (select ordinality - 0.5 from jsonb_array_elements(p.section_order) with ordinality
         where value = '"certifications"'),
        (select ordinality - 0.5 from jsonb_array_elements(p.section_order) with ordinality
         where value = '"contact"'),
        1000
      )
  ) as items
)
where not (p.section_order ? 'education');

alter table public.focus_profiles alter column section_order
  set default '["about","services","experience","samples","projects","skills","education","certifications","testimonials","faq","contact"]';


-- #############################################################################
-- 0013_education_files.sql
-- #############################################################################

-- =============================================================================
-- Photos or PDFs for an education entry (diploma, certificate of graduation,
-- transcript), each with an optional description. Shown in a view-only viewer.
--
-- =============================================================================

-- [{ "url": "https://...", "kind": "image" | "pdf", "name": "file name", "caption": "..." }]
-- Photos live in the "images" bucket, PDFs in the "resumes" bucket (both under education/).
alter table public.education
  add column files jsonb not null default '[]' check (jsonb_typeof(files) = 'array');


-- #############################################################################
-- 0014_sample_videos.sql
-- #############################################################################

-- =============================================================================
-- Videos in work samples: a "videos" storage bucket for uploaded clips (MP4,
-- WebM, MOV, 50 MB max, the largest upload the free plan allows). Video links
-- (YouTube, Loom, Vimeo, Google Drive) need no setup: they're stored in the
-- sample's items like photos and PDFs.
--
-- =============================================================================

-- Public like the other buckets: anyone with a video's link can watch it.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('videos', 'videos', true, 52428800, -- 50 MB
    array['video/mp4', 'video/webm', 'video/quicktime'])
on conflict (id) do nothing;

-- Same rules as the images and resumes buckets: only the admin can upload,
-- replace, or delete. Recreated to add the new bucket to each one.
drop policy "Admin can see files" on storage.objects;
drop policy "Admin can upload files" on storage.objects;
drop policy "Admin can replace files" on storage.objects;
drop policy "Admin can delete files" on storage.objects;

create policy "Admin can see files" on storage.objects
  for select to authenticated
  using (bucket_id in ('images', 'resumes', 'videos') and (select private.is_admin()));

create policy "Admin can upload files" on storage.objects
  for insert to authenticated
  with check (bucket_id in ('images', 'resumes', 'videos') and (select private.is_admin()));

create policy "Admin can replace files" on storage.objects
  for update to authenticated
  using (bucket_id in ('images', 'resumes', 'videos') and (select private.is_admin()))
  with check (bucket_id in ('images', 'resumes', 'videos') and (select private.is_admin()));

create policy "Admin can delete files" on storage.objects
  for delete to authenticated
  using (bucket_id in ('images', 'resumes', 'videos') and (select private.is_admin()));


-- #############################################################################
-- 0015_ai_team.sql
-- #############################################################################

-- Profiles: show/hide any homepage section (Admin > Profiles, the eye icon).
alter table public.focus_profiles
  add column hidden_sections jsonb not null default '[]' check (jsonb_typeof(hidden_sections) = 'array');


-- #############################################################################
-- 0017_work_values.sql
-- #############################################################################

-- =============================================================================
-- "How I work": short values shown in the About section, under the location
-- and reply-time card. Edit, add (up to 6), reorder or remove them in
-- Admin > Site settings.
--
-- =============================================================================

-- [{ "title": "Accuracy first", "text": "One line about it." }, ...]
alter table public.site_settings
  add column work_values jsonb not null default '[]' check (jsonb_typeof(work_values) = 'array');


-- #############################################################################
-- 0019_profile_text.sql
-- #############################################################################

-- Each profile can have its own About text, "How I work" values and
-- availability badge. Empty (null) = the shared one from Site settings.
begin;

-- 1. The new per-profile columns (null = use Site settings)
alter table public.focus_profiles
  add column about text check (about is null or char_length(about) <= 5000),
  add column availability_text text check (availability_text is null or char_length(availability_text) <= 150),
  add column work_values jsonb check (work_values is null or jsonb_typeof(work_values) = 'array');

commit;


-- #############################################################################
-- 0021_office_chat.sql
-- #############################################################################

-- Where a message came from (empty = the contact form).
alter table public.messages
  add column source text check (source is null or char_length(source) <= 50);


-- #############################################################################
-- 0023_sample_files.sql
-- #############################################################################

-- =============================================================================
-- Spreadsheets as sample downloads: a "files" bucket for Excel and CSV files
-- (a work sample's "Add spreadsheet"). Same rules as the other buckets: anyone
-- can download, only the admin can upload, replace or delete.
--
-- =============================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('files', 'files', true, 10485760, -- 10 MB
    array[
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'application/vnd.ms-excel',
      'text/csv'
    ])
on conflict (id) do nothing;

-- Recreated to add the new bucket to each one
drop policy "Admin can see files" on storage.objects;
drop policy "Admin can upload files" on storage.objects;
drop policy "Admin can replace files" on storage.objects;
drop policy "Admin can delete files" on storage.objects;

create policy "Admin can see files" on storage.objects
  for select to authenticated
  using (bucket_id in ('images', 'resumes', 'videos', 'files') and (select private.is_admin()));

create policy "Admin can upload files" on storage.objects
  for insert to authenticated
  with check (bucket_id in ('images', 'resumes', 'videos', 'files') and (select private.is_admin()));

create policy "Admin can replace files" on storage.objects
  for update to authenticated
  using (bucket_id in ('images', 'resumes', 'videos', 'files') and (select private.is_admin()))
  with check (bucket_id in ('images', 'resumes', 'videos', 'files') and (select private.is_admin()));

create policy "Admin can delete files" on storage.objects
  for delete to authenticated
  using (bucket_id in ('images', 'resumes', 'videos', 'files') and (select private.is_admin()));


-- #############################################################################
-- 0024_promo_video.sql
-- #############################################################################

-- =============================================================================
-- Promo videos (Admin > Profiles > a profile > Promo video).
--
-- 1. Each profile can have its own short video (the "videos" bucket), an
--    optional poster image ("images"), a caption, and an on/off switch. A
--    profile shows its video only when one is uploaded AND the switch is on.
-- 2. One row per play and per "watched to the end", like résumé downloads:
--    anyone can record one, only the admin can read them. No visitor details
--    are stored. (The site doesn't record the admin's own visits.)
--
-- =============================================================================

alter table public.focus_profiles
  add column if not exists promo_video_url text,
  add column if not exists promo_poster_url text,
  add column if not exists promo_caption text check (char_length(promo_caption) <= 160),
  add column if not exists promo_enabled boolean not null default false;

create table if not exists public.promo_video_events (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.focus_profiles (id) on delete cascade,
  kind text not null check (kind in ('play', 'complete')),
  created_at timestamptz not null default now()
);

create index if not exists promo_video_events_profile_idx on public.promo_video_events (profile_id, kind);

grant insert on public.promo_video_events to anon, authenticated;
grant select, delete on public.promo_video_events to authenticated;

alter table public.promo_video_events enable row level security;

drop policy if exists "Anyone can record a video play" on public.promo_video_events;
drop policy if exists "Admin can read video plays" on public.promo_video_events;
drop policy if exists "Admin can delete video plays" on public.promo_video_events;

create policy "Anyone can record a video play" on public.promo_video_events
  for insert to anon, authenticated with check (kind in ('play', 'complete'));

create policy "Admin can read video plays" on public.promo_video_events
  for select to authenticated using ((select private.is_admin()));

create policy "Admin can delete video plays" on public.promo_video_events
  for delete to authenticated using ((select private.is_admin()));


-- #############################################################################
-- 0025_blog.sql
-- #############################################################################

-- =============================================================================
-- Blog (Admin > Blog).
--
-- 1. blog_posts: one row per post. Visitors can only ever read posts that are
--    published, or scheduled with a publish time that has passed: drafts and
--    future posts can't be reached from the public site at all. Only the
--    admin can add, change or delete posts.
-- 2. The "blog" storage bucket: JPG, PNG and WebP only, 5 MB max (checked by
--    Supabase itself). Anyone can view; only the admin can upload or delete.
-- 3. site_settings.blog: the blog's settings (on/off, posts per page, how many
--    posts the profile preview shows). Missing = the defaults.
-- 4. The Computer Engineer profile starts with its blog section off.
--
-- =============================================================================

-- 1. Posts
create table if not exists public.blog_posts (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 100),
  title text not null check (char_length(title) between 1 and 160),
  excerpt text not null default '' check (char_length(excerpt) <= 300),
  content text not null default '' check (char_length(content) <= 100000),
  cover_url text,
  cover_alt text not null default '' check (char_length(cover_alt) <= 200),
  category text not null default '' check (char_length(category) <= 60),
  tags text[] not null default '{}',
  show_for uuid[] not null default '{}', -- profile IDs the post shows on
  status text not null default 'draft' check (status in ('draft', 'published', 'scheduled')),
  publish_at timestamptz, -- scheduled: when it goes live
  published_at timestamptz, -- set when it first goes live
  featured boolean not null default false,
  meta_title text not null default '' check (char_length(meta_title) <= 120),
  meta_description text not null default '' check (char_length(meta_description) <= 300),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists blog_posts_live_idx on public.blog_posts (status, publish_at);

alter table public.blog_posts enable row level security;

drop policy if exists "Anyone can read live posts" on public.blog_posts;
drop policy if exists "Admin can add posts" on public.blog_posts;
drop policy if exists "Admin can change posts" on public.blog_posts;
drop policy if exists "Admin can delete posts" on public.blog_posts;

-- Live = published, or scheduled and its time has come. The admin sees everything.
create policy "Anyone can read live posts" on public.blog_posts
  for select to anon, authenticated
  using (
    status = 'published'
    or (status = 'scheduled' and publish_at is not null and publish_at <= now())
    or (select private.is_admin())
  );
create policy "Admin can add posts" on public.blog_posts
  for insert to authenticated with check ((select private.is_admin()));
create policy "Admin can change posts" on public.blog_posts
  for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "Admin can delete posts" on public.blog_posts
  for delete to authenticated using ((select private.is_admin()));

grant select on public.blog_posts to anon, authenticated;
grant insert, update, delete on public.blog_posts to authenticated;

-- 2. Images: the "blog" bucket
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('blog', 'blog', true, 5242880, array['image/jpeg', 'image/png', 'image/webp']) -- 5 MB
on conflict (id) do nothing;

-- Recreated to add the new bucket to each one
drop policy "Admin can see files" on storage.objects;
drop policy "Admin can upload files" on storage.objects;
drop policy "Admin can replace files" on storage.objects;
drop policy "Admin can delete files" on storage.objects;

create policy "Admin can see files" on storage.objects
  for select to authenticated
  using (bucket_id in ('images', 'resumes', 'videos', 'files', 'blog') and (select private.is_admin()));

create policy "Admin can upload files" on storage.objects
  for insert to authenticated
  with check (bucket_id in ('images', 'resumes', 'videos', 'files', 'blog') and (select private.is_admin()));

create policy "Admin can replace files" on storage.objects
  for update to authenticated
  using (bucket_id in ('images', 'resumes', 'videos', 'files', 'blog') and (select private.is_admin()))
  with check (bucket_id in ('images', 'resumes', 'videos', 'files', 'blog') and (select private.is_admin()));

create policy "Admin can delete files" on storage.objects
  for delete to authenticated
  using (bucket_id in ('images', 'resumes', 'videos', 'files', 'blog') and (select private.is_admin()));

-- 3. Settings
alter table public.site_settings add column if not exists blog jsonb;


-- #############################################################################
-- Starting content (edit everything later in /admin)
-- #############################################################################

-- Service categories
insert into public.service_categories (name, slug, description, icon, status, sort_order) values
  ('Bookkeeping & Data Entry', 'bookkeeping', 'Accurate entries and clean records, ready for your accountant.', 'Calculator', 'active', 1),
  ('Admin & General Support', 'admin', 'Day-to-day admin handled carefully, so you can focus on your business.', 'ClipboardList', 'active', 2);

-- Services. The "hidden" ones are off until he confirms he does them
-- (switch them on in Admin > Services).
insert into public.services (category_id, title, description, icon, status, sort_order)
select c.id, s.title, s.description, s.icon, s.status, s.sort_order
from (values
  ('bookkeeping', 'Xero Data Entry', 'Entering bills, invoices and receipts into Xero, checked against the source.', 'Receipt', 'active', 1),
  ('bookkeeping', 'Data Encoding', 'Fast, accurate encoding into spreadsheets and business systems.', 'Keyboard', 'active', 2),
  ('bookkeeping', 'Spreadsheet Cleanup', 'Fixing messy sheets: duplicates, formats and missing details.', 'Database', 'active', 3),
  ('bookkeeping', 'Records Organisation', 'Keeping invoices, receipts and documents filed and easy to find.', 'FolderOpen', 'active', 4),
  ('bookkeeping', 'Bank Reconciliation Support', 'Matching bank transactions in Xero, flagging anything that doesn''t match.', 'Calculator', 'hidden', 5),
  ('bookkeeping', 'Bills & Invoice Tracking', 'Tracking what''s due and what''s paid, so nothing is missed.', 'CalendarClock', 'hidden', 6),
  ('admin', 'General VA', 'Email, scheduling, research and everyday admin tasks.', 'Briefcase', 'active', 1),
  ('admin', 'Inbox & Calendar', 'Sorting email, replying with templates you approve, booking appointments.', 'MessagesSquare', 'active', 2),
  ('admin', 'Order & Shipment Records', 'Logging orders and shipments and keeping their records up to date.', 'FileText', 'active', 3),
  ('admin', 'Document Preparation', 'Clean, consistent documents, forms and reports.', 'ClipboardList', 'active', 4)
) as s (category_slug, title, description, icon, status, sort_order)
join public.service_categories c on c.slug = s.category_slug;

-- The 2 profiles (Bookkeeping is the main one, shown at "/")
insert into public.focus_profiles
  (slug, label, headline, pitch, highlighted_category_ids, section_order, status, sort_order)
values
  ('bookkeeping-va', 'Bookkeeping & Data Entry VA',
    'Accurate Xero entries and clean records, so your books are always ready.',
    'I enter and check your bills, invoices and receipts in Xero, keep your spreadsheets clean and your records organised, with the same care I use every day at work.',
    array[
      (select id from public.service_categories where slug = 'bookkeeping'),
      (select id from public.service_categories where slug = 'admin')
    ],
    '["about","services","experience","samples","skills","education","certifications","testimonials","faq","blog","contact"]',
    'active', 1),
  ('general-va', 'General & Admin VA',
    'Reliable admin support that keeps your business organised.',
    'Inbox, calendar, data entry and records handled carefully, backed by hands-on admin work in logistics and franchise operations.',
    array[
      (select id from public.service_categories where slug = 'admin'),
      (select id from public.service_categories where slug = 'bookkeeping')
    ],
    '["about","services","experience","samples","skills","education","certifications","testimonials","faq","blog","contact"]',
    'active', 2);

-- Site-wide settings (the single row). [Bracketed] text = fill in later.
insert into public.site_settings
  (id, name, email, about, social_links, availability_text, reply_time_text, default_profile_id)
values (
  1,
  '[Your Name]',
  'CHANGE-ME@example.com',
  E'I''m a virtual assistant from the Philippines. I have a degree in Education and I''m a Licensed Professional Teacher (LPT), so I''m used to being careful, organised and clear when I explain things.\n\nI worked as an admin at J&T Express, and I now handle encoding and Xero data entry for a Shell franchise company. [Add a sentence about how you work with clients: hours, communication, reliability.]',
  '[]',
  'Open to new clients · Philippines (UTC+8)',
  'Usually replies within a day',
  (select id from public.focus_profiles where slug = 'bookkeeping-va')
);

-- Skills ("icon" empty = the logo is found by name, e.g. Xero)
insert into public.skills (name, skill_group, show_for, sort_order) values
  ('Data entry and encoding', 'admin', '{}', 1),
  ('Records and document management', 'admin', '{}', 2),
  ('Attention to detail', 'admin', '{}', 3),
  ('Clear written communication', 'admin', '{}', 4),
  ('Xero', 'technical', '{}', 5),
  ('Google Sheets', 'technical', '{}', 6),
  ('Google Docs', 'technical', '{}', 7),
  ('Gmail', 'technical', '{}', 8);

-- His teaching license, first under Credentials (add the license number,
-- dates and a watermarked picture later in Admin > Certificates)
insert into public.certificates (title, issuer, sort_order) values
  ('Licensed Professional Teacher (LPT)', 'Professional Regulation Commission (PRC)', 1);

-- Check: 2 profiles, 10 services (2 hidden), 8 skills, 1 certificate
select (select count(*) from public.focus_profiles) as profiles,
       (select count(*) from public.services) as services,
       (select count(*) from public.skills) as skills,
       (select count(*) from public.certificates) as certificates;
