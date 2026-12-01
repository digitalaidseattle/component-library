# @digitalaidseattle/profile-management-supabase

Supabase data access for [`@digitalaidseattle/profile-management`](../profile-management/README.md), plus a reference database migration.

## Install

```bash
yarn add @digitalaidseattle/profile-management @digitalaidseattle/profile-management-supabase
```

## 1. Create the tables

Copy `migrations/001_profile_management.sql` into your venture's `supabase/migrations` folder, or run it in the Supabase SQL editor. It creates these tables:

| Table | Holds |
|---|---|
| `profile` | People |
| `profile_group` | Groups (`group` is a reserved word in SQL) |
| `membership` | Who is in which group, with their `roles`. A person can be in a group only once. |
| `address` | Addresses for a person or a group |

Deleting a person or a group also deletes their memberships and addresses.

The migration is a starting point. Your venture owns its schema, so when you extend the types, add the columns in your own migrations.

### Row level security

The migration turns on row level security. Its default policy lets any **signed-in Supabase user** read and write, which suits a staff-only app. Tighten the policies if volunteers or the public can sign in to your app.

If your app signs people in with something other than Supabase Auth (for example Firebase, as `das-admin` does), Supabase treats every request as anonymous, so the default policy blocks it. In that case:
- set up Supabase [third-party auth](https://supabase.com/docs/guides/auth/third-party/overview) for your provider, or
- write policies that fit your setup.

Don't open the tables to `anon` with real data in them.

## 2. Configure

```tsx
import { SupabaseConfiguration } from "@digitalaidseattle/supabase";
import { Configuration, GroupService, ProfileService } from "@digitalaidseattle/profile-management";
import {
  SupabaseAddressDao, SupabaseGroupDao, SupabaseMembershipDao, SupabaseProfileDao
} from "@digitalaidseattle/profile-management-supabase";

SupabaseConfiguration.props({
  supabaseUrl: import.meta.env.VITE_SUPABASE_URL,
  anonKey: import.meta.env.VITE_SUPABASE_ANON_KEY
});

const membershipDao = new SupabaseMembershipDao();
Configuration.props({
  profileService: new ProfileService(new SupabaseProfileDao(), new SupabaseAddressDao(), membershipDao),
  groupService: new GroupService(new SupabaseGroupDao(), membershipDao, ["leader", "volunteer"])
});
```

By default, the DAOs use the client from `SupabaseConfiguration`. You can pass your own client as the first argument instead.

## Using your own table names

If your venture already has tables for these, pass their names as the second argument:

```tsx
const tables = { profile: "people", group: "teams", membership: "team_members", address: "locations" };

new SupabaseProfileDao(client, tables);
new SupabaseGroupDao(client, tables);
new SupabaseMembershipDao(client, tables);
new SupabaseAddressDao(client, tables);
```

Your tables need the same columns and foreign keys as the migration. Groups load their members through the membership table, which needs foreign keys to both the profile and group tables.

## Development

```bash
cd packages/profile-management-supabase
npx vitest run
```

The tests use a fake Supabase client. The migration was checked against Postgres. The PostgREST query that loads a group's members has not yet been run against a live Supabase project.
