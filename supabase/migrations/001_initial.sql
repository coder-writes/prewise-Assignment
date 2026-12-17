create table if not exists public.app_users (
  id uuid primary key,
  name text not null,
  role text not null check (role in ('Creator', 'Reviewer'))
);

create table if not exists public.requests (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(btrim(title)) between 1 and 120),
  description text not null check (char_length(btrim(description)) between 1 and 4000),
  status text not null default 'Draft'
    check (status in ('Draft', 'Submitted', 'Approved', 'Rejected', 'Cancelled')),
  created_by uuid not null references public.app_users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists requests_created_by_idx on public.requests(created_by);
create index if not exists requests_created_at_idx on public.requests(created_at desc);

alter table public.app_users enable row level security;
alter table public.requests enable row level security;
revoke all on public.app_users, public.requests from anon, authenticated;
grant select on public.app_users to service_role;
grant select, insert, update on public.requests to service_role;

insert into public.app_users (id, name, role) values
  ('10000000-0000-4000-8000-000000000001', 'Alex Morgan', 'Creator'),
  ('10000000-0000-4000-8000-000000000002', 'Jamie Patel', 'Reviewer')
on conflict (id) do nothing;
