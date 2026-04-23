-- EHS Platform — initial schema
-- Phase 1: Site Inspection + SAIL (Safety Action Item List)
-- Multi-tenant via RLS. USC staff see all orgs; clients see only their own.

set check_function_bodies = off;

-- ---------- Organizations ----------
create table organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  type text not null check (type in ('usc', 'client')),
  industry text,
  naics_code text,
  address text,
  city text,
  state text,
  zip text,
  primary_contact_name text,
  primary_contact_email text,
  primary_contact_phone text,
  subscription_tier text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------- Sites (physical facilities) ----------
create table sites (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id) on delete cascade,
  name text not null,
  address text,
  city text,
  state text,
  zip text,
  visit_frequency text, -- 'monthly', 'quarterly', 'semi_annual', 'annual'
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index sites_org_idx on sites(organization_id);

-- ---------- User profiles (extends auth.users) ----------
create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  full_name text,
  role text not null check (role in ('usc_admin', 'usc_advisor', 'client_admin', 'client_user')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Map users to client orgs (USC advisors can map to many)
create table organization_members (
  organization_id uuid not null references organizations(id) on delete cascade,
  user_id uuid not null references profiles(id) on delete cascade,
  member_role text not null default 'member',
  created_at timestamptz not null default now(),
  primary key (organization_id, user_id)
);
create index org_members_user_idx on organization_members(user_id);

-- ---------- Inspections (site visit reports) ----------
create table inspections (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id) on delete cascade,
  site_id uuid not null references sites(id) on delete cascade,
  type text not null check (type in ('hs_site_visit', 'environmental', 'compliance_assessment')),
  report_number text unique,
  visit_date date not null,
  completed_by uuid references profiles(id),
  assisted_by uuid references profiles(id),
  status text not null default 'draft' check (status in ('draft', 'in_review', 'final')),

  -- Report sections as jsonb (flexible, queryable)
  facility_inspection jsonb default '{}'::jsonb,
  injury_incident_review jsonb default '{}'::jsonb,
  employee_training jsonb default '{}'::jsonb,
  safety_committee jsonb default '{}'::jsonb,
  ehs_programs jsonb default '{}'::jsonb,
  other_activities jsonb default '{}'::jsonb,
  environmental jsonb default '{}'::jsonb,
  industrial_hygiene jsonb default '{}'::jsonb,
  site_priorities jsonb default '{}'::jsonb,
  follow_up_items jsonb default '{}'::jsonb,
  psa_contact_verified boolean default false,

  finalized_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index inspections_site_idx on inspections(site_id, visit_date desc);
create index inspections_org_idx on inspections(organization_id, visit_date desc);

-- ---------- SAIL items (Safety Action Item List) ----------
create table sail_items (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id) on delete cascade,
  site_id uuid not null references sites(id) on delete cascade,
  created_inspection_id uuid references inspections(id) on delete set null,
  title text not null,
  description text,
  category text, -- 'ppe', 'electrical', 'fall_protection', 'loto', 'housekeeping', etc
  priority text not null default 'medium' check (priority in ('low', 'medium', 'high', 'critical')),
  assigned_to uuid references profiles(id),
  assigned_to_name text, -- fallback when assignee isn't a platform user yet
  due_date date,
  status text not null default 'open' check (status in ('open', 'in_progress', 'closed', 'verified')),
  closed_at timestamptz,
  closed_by uuid references profiles(id),
  closure_notes text,
  regulatory_reference text, -- e.g., '29 CFR 1910.147'
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index sail_site_status_idx on sail_items(site_id, status);
create index sail_org_idx on sail_items(organization_id);
create index sail_due_idx on sail_items(due_date) where status in ('open', 'in_progress');

-- ---------- Attachments (photos, documents tied to inspections or SAIL) ----------
create table attachments (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id) on delete cascade,
  entity_type text not null check (entity_type in ('inspection', 'sail_item')),
  entity_id uuid not null,
  storage_path text not null,
  file_name text not null,
  mime_type text,
  size_bytes bigint,
  caption text,
  uploaded_by uuid references profiles(id),
  created_at timestamptz not null default now()
);
create index attachments_entity_idx on attachments(entity_type, entity_id);

-- ---------- updated_at triggers ----------
create or replace function set_updated_at() returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger organizations_updated_at before update on organizations
  for each row execute function set_updated_at();
create trigger sites_updated_at before update on sites
  for each row execute function set_updated_at();
create trigger profiles_updated_at before update on profiles
  for each row execute function set_updated_at();
create trigger inspections_updated_at before update on inspections
  for each row execute function set_updated_at();
create trigger sail_items_updated_at before update on sail_items
  for each row execute function set_updated_at();

-- ---------- Auth helpers ----------
create or replace function public.is_usc_staff() returns boolean as $$
  select exists (
    select 1 from profiles
    where id = auth.uid() and role in ('usc_admin', 'usc_advisor')
  );
$$ language sql stable security definer set search_path = public;

create or replace function public.user_org_ids() returns setof uuid as $$
  select organization_id from organization_members where user_id = auth.uid();
$$ language sql stable security definer set search_path = public;

-- ---------- RLS ----------
alter table organizations enable row level security;
alter table sites enable row level security;
alter table profiles enable row level security;
alter table organization_members enable row level security;
alter table inspections enable row level security;
alter table sail_items enable row level security;
alter table attachments enable row level security;

-- Profiles: everyone reads their own; USC reads all
create policy profiles_self_read on profiles for select
  using (id = auth.uid() or public.is_usc_staff());
create policy profiles_self_update on profiles for update
  using (id = auth.uid()) with check (id = auth.uid());
create policy profiles_usc_all on profiles for all
  using (public.is_usc_staff()) with check (public.is_usc_staff());

-- Organizations
create policy orgs_read on organizations for select
  using (public.is_usc_staff() or id in (select public.user_org_ids()));
create policy orgs_usc_write on organizations for all
  using (public.is_usc_staff()) with check (public.is_usc_staff());

-- Sites
create policy sites_read on sites for select
  using (public.is_usc_staff() or organization_id in (select public.user_org_ids()));
create policy sites_usc_write on sites for all
  using (public.is_usc_staff()) with check (public.is_usc_staff());

-- Org members
create policy org_members_read on organization_members for select
  using (public.is_usc_staff() or user_id = auth.uid());
create policy org_members_usc_write on organization_members for all
  using (public.is_usc_staff()) with check (public.is_usc_staff());

-- Inspections
create policy inspections_read on inspections for select
  using (public.is_usc_staff() or organization_id in (select public.user_org_ids()));
create policy inspections_usc_write on inspections for all
  using (public.is_usc_staff()) with check (public.is_usc_staff());

-- SAIL items (clients can read; USC can read+write)
create policy sail_read on sail_items for select
  using (public.is_usc_staff() or organization_id in (select public.user_org_ids()));
create policy sail_usc_write on sail_items for all
  using (public.is_usc_staff()) with check (public.is_usc_staff());

-- Attachments
create policy attachments_read on attachments for select
  using (public.is_usc_staff() or organization_id in (select public.user_org_ids()));
create policy attachments_usc_write on attachments for all
  using (public.is_usc_staff()) with check (public.is_usc_staff());
