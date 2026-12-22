create table if not exists public.party_profiles (
 id text primary key,
 body jsonb not null,
 credentials jsonb
);
create unique index if not exists party_login_unique
 on public.party_profiles (lower(credentials->>'login'))
 where credentials is not null;
alter table public.party_profiles enable row level security;
revoke all on public.party_profiles from anon, authenticated;
grant select,insert,update on public.party_profiles to service_role;
