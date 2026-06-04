-- 計畫經費執行平台
-- Supabase / PostgreSQL 初始資料表結構
-- 可直接貼到 Supabase SQL Editor 執行

create extension if not exists "pgcrypto";

-- 角色列舉
do $$
begin
  if not exists (
    select 1
    from pg_type
    where typname = 'app_role'
  ) then
    create type public.app_role as enum (
      'system_admin',
      'project_manager',
      'subproject_owner',
      'executor',
      'viewer'
    );
  end if;
end$$;

-- 使用者資料
create table if not exists public.users (
  id uuid primary key references auth.users(id) on delete cascade,
  email text unique,
  display_name text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 計畫
create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  school_year text,
  owner_unit text,
  description text,
  status text not null default 'active',
  created_by uuid references public.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 子計畫
create table if not exists public.subprojects (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  name text not null,
  description text,
  status text not null default 'active',
  created_by uuid references public.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 使用者權限
create table if not exists public.memberships (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  project_id uuid references public.projects(id) on delete cascade,
  subproject_id uuid references public.subprojects(id) on delete cascade,
  role public.app_role not null,
  created_by uuid references public.users(id) on delete set null,
  created_at timestamptz not null default now(),
  constraint memberships_scope_check check (
    not (project_id is null and subproject_id is not null)
  )
);

create unique index if not exists memberships_unique_scope
on public.memberships (
  user_id,
  coalesce(project_id, '00000000-0000-0000-0000-000000000000'::uuid),
  coalesce(subproject_id, '00000000-0000-0000-0000-000000000000'::uuid),
  role
);

-- 概算表科目
create table if not exists public.budget_items (
  id uuid primary key default gen_random_uuid(),
  subproject_id uuid not null references public.subprojects(id) on delete cascade,
  code text,
  name text not null,
  amount numeric(14,2) not null default 0,
  purpose text,
  keywords text[] not null default '{}',
  created_by uuid references public.users(id) on delete set null,
  updated_by uuid references public.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 支出紀錄
create table if not exists public.expenses (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  subproject_id uuid not null references public.subprojects(id) on delete cascade,
  budget_item_id uuid references public.budget_items(id) on delete set null,
  expense_date date not null,
  amount numeric(14,2) not null default 0,
  summary text,
  raw_note text,
  parsed_result_json jsonb,
  final_result_json jsonb,
  created_by uuid references public.users(id) on delete set null,
  updated_by uuid references public.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 操作紀錄
create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  entity_type text not null,
  entity_id uuid not null,
  action text not null,
  before_json jsonb,
  after_json jsonb,
  operator_user_id uuid references public.users(id) on delete set null,
  created_at timestamptz not null default now()
);

-- updated_at 自動更新
create or replace function public.set_current_timestamp_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_users_updated_at on public.users;
create trigger set_users_updated_at
before update on public.users
for each row
execute function public.set_current_timestamp_updated_at();

drop trigger if exists set_projects_updated_at on public.projects;
create trigger set_projects_updated_at
before update on public.projects
for each row
execute function public.set_current_timestamp_updated_at();

drop trigger if exists set_subprojects_updated_at on public.subprojects;
create trigger set_subprojects_updated_at
before update on public.subprojects
for each row
execute function public.set_current_timestamp_updated_at();

drop trigger if exists set_budget_items_updated_at on public.budget_items;
create trigger set_budget_items_updated_at
before update on public.budget_items
for each row
execute function public.set_current_timestamp_updated_at();

drop trigger if exists set_expenses_updated_at on public.expenses;
create trigger set_expenses_updated_at
before update on public.expenses
for each row
execute function public.set_current_timestamp_updated_at();

-- 新註冊使用者自動同步到 public.users
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.users (id, email, display_name)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'name', split_part(new.email, '@', 1))
  )
  on conflict (id) do update
  set
    email = excluded.email,
    display_name = coalesce(excluded.display_name, public.users.display_name),
    updated_at = now();

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row
execute function public.handle_new_user();

-- RLS 啟用
alter table public.users enable row level security;
alter table public.projects enable row level security;
alter table public.subprojects enable row level security;
alter table public.memberships enable row level security;
alter table public.budget_items enable row level security;
alter table public.expenses enable row level security;
alter table public.audit_logs enable row level security;

-- 判斷是否為 system_admin
create or replace function public.is_system_admin(target_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.memberships m
    where m.user_id = target_user_id
      and m.role = 'system_admin'
  );
$$;

revoke all on function public.is_system_admin(uuid) from public;
grant execute on function public.is_system_admin(uuid) to anon, authenticated, service_role;

-- users 政策
drop policy if exists "users can read self or admins read all" on public.users;
create policy "users can read self or admins read all"
on public.users
for select
using (
  auth.uid() = id
  or public.is_system_admin(auth.uid())
);

-- memberships 政策
drop policy if exists "users can read own memberships" on public.memberships;
create policy "users can read own memberships"
on public.memberships
for select
using (
  auth.uid() = user_id
  or public.is_system_admin(auth.uid())
);

drop policy if exists "admins manage memberships" on public.memberships;
create policy "admins manage memberships"
on public.memberships
for all
using (public.is_system_admin(auth.uid()))
with check (public.is_system_admin(auth.uid()));

-- projects 政策
drop policy if exists "authorized users can read projects" on public.projects;
create policy "authorized users can read projects"
on public.projects
for select
using (
  public.is_system_admin(auth.uid())
  or exists (
    select 1
    from public.memberships m
    where m.user_id = auth.uid()
      and m.project_id = projects.id
  )
);

drop policy if exists "admins and project managers manage projects" on public.projects;
create policy "admins and project managers manage projects"
on public.projects
for all
using (
  public.is_system_admin(auth.uid())
)
with check (
  public.is_system_admin(auth.uid())
);

-- subprojects 政策
drop policy if exists "authorized users can read subprojects" on public.subprojects;
create policy "authorized users can read subprojects"
on public.subprojects
for select
using (
  public.is_system_admin(auth.uid())
  or exists (
    select 1
    from public.memberships m
    where m.user_id = auth.uid()
      and (
        m.subproject_id = subprojects.id
        or (m.project_id = subprojects.project_id and m.subproject_id is null)
      )
  )
);

-- budget_items 政策
drop policy if exists "authorized users can read budget items" on public.budget_items;
create policy "authorized users can read budget items"
on public.budget_items
for select
using (
  public.is_system_admin(auth.uid())
  or exists (
    select 1
    from public.memberships m
    join public.subprojects sp on sp.id = budget_items.subproject_id
    where m.user_id = auth.uid()
      and (
        m.subproject_id = sp.id
        or (m.project_id = sp.project_id and m.subproject_id is null)
      )
  )
);

-- expenses 政策
drop policy if exists "authorized users can read expenses" on public.expenses;
create policy "authorized users can read expenses"
on public.expenses
for select
using (
  public.is_system_admin(auth.uid())
  or exists (
    select 1
    from public.memberships m
    where m.user_id = auth.uid()
      and (
        m.subproject_id = expenses.subproject_id
        or (m.project_id = expenses.project_id and m.subproject_id is null)
      )
  )
);

comment on table public.memberships is '使用者在計畫或子計畫上的角色權限';
comment on table public.budget_items is '子計畫的經費概算表科目';
comment on table public.expenses is '支出登錄與解析後確認的正式紀錄';
