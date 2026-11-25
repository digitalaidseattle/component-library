-- 001_profile_management.sql
--
-- Reference schema for @digitalaidseattle/profile-management on Supabase.
-- Optional: copy into your venture's supabase/migrations folder and adapt it.
-- Your venture owns its schema; add columns here when you extend the base types.
--
-- @copyright 2026 Digital Aid Seattle

create table profile (
    id          uuid primary key default gen_random_uuid(),
    created_at  timestamptz not null default now(),
    created_by  text,
    updated_at  timestamptz,
    updated_by  text,

    name        text not null default '',
    first_name  text not null default '',
    last_name   text not null default '',
    email       text not null default '',
    phone       text not null default '',
    location    text not null default '',
    pic_url     text,
    status      text not null default 'active' check (status in ('active', 'inactive')),
    auth_id     uuid references auth.users (id) on delete set null
);

-- import/export matches people by email
create index profile_email_idx on profile (lower(email));

-- "group" is a reserved word in SQL, so the table is profile_group
create table profile_group (
    id          uuid primary key default gen_random_uuid(),
    created_at  timestamptz not null default now(),
    created_by  text,
    updated_at  timestamptz,
    updated_by  text,

    name        text not null,
    type        text not null default 'none',
    description text not null default '',
    pic_url     text,
    status      text not null default 'active' check (status in ('active', 'inactive'))
);

-- a person's place in a group; roles are per membership (e.g. 'leader')
create table membership (
    id          uuid primary key default gen_random_uuid(),
    created_at  timestamptz not null default now(),
    created_by  text,
    updated_at  timestamptz,
    updated_by  text,

    profile_id  uuid not null references profile (id) on delete cascade,
    group_id    uuid not null references profile_group (id) on delete cascade,
    roles       text[] not null default '{}',

    unique (group_id, profile_id)
);

create index membership_profile_idx on membership (profile_id);

create table address (
    id          uuid primary key default gen_random_uuid(),
    created_at  timestamptz not null default now(),
    created_by  text,
    updated_at  timestamptz,
    updated_by  text,

    type        text not null default '',
    profile_id  uuid references profile (id) on delete cascade,
    group_id    uuid references profile_group (id) on delete cascade,
    street_1    text not null default '',
    street_2    text not null default '',
    city        text not null default '',
    state       text not null default '',
    country     text not null default '',
    postal_code text not null default '',

    check (profile_id is not null or group_id is not null)
);

create index address_profile_idx on address (profile_id);
create index address_group_idx on address (group_id);

-- Row level security.
-- Default: any signed-in user can read and write. This suits a staff-only app.
-- Tighten these policies if volunteers or the public can sign in to your app.
alter table profile enable row level security;
alter table profile_group enable row level security;
alter table membership enable row level security;
alter table address enable row level security;

create policy "authenticated full access" on profile
    for all to authenticated using (true) with check (true);
create policy "authenticated full access" on profile_group
    for all to authenticated using (true) with check (true);
create policy "authenticated full access" on membership
    for all to authenticated using (true) with check (true);
create policy "authenticated full access" on address
    for all to authenticated using (true) with check (true);
