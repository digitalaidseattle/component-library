# @digitalaidseattle/profile-management

Manage the people in a venture (staff, members, participants or volunteers) and the groups they belong to.

It provides:

- **Profiles**: a searchable list of people, an add/edit dialog and a profile page.
- **Groups** (teams, committees, cohorts): a group list, a group page and member management.
- **Roles**: a person's roles within each group, such as `leader`.
- **CSV import and export** of people.

The package is a base to build on. You choose the pages, routes and backend, and you extend the types and screens with your own fields.

## Install

```bash
yarn add @digitalaidseattle/profile-management
```

Peer dependencies: `react`, `react-router-dom`, `@mui/material` and `@ant-design/icons`.

## Set up

Create the services with your data access objects (DAOs), then configure the package once at start-up:

```tsx
import { Configuration, GroupService, ProfileService } from "@digitalaidseattle/profile-management";
import {
  SupabaseAddressDao, SupabaseGroupDao, SupabaseMembershipDao, SupabaseProfileDao
} from "@digitalaidseattle/profile-management-supabase";

const membershipDao = new SupabaseMembershipDao();

Configuration.props({
  profileService: new ProfileService(new SupabaseProfileDao(), new SupabaseAddressDao(), membershipDao),
  // the third argument is your role list; leave it out to allow any role name
  groupService: new GroupService(new SupabaseGroupDao(), membershipDao, ["leader", "volunteer", "staff"])
});
```

For Supabase, use [`@digitalaidseattle/profile-management-supabase`](../profile-management-supabase/README.md) and its reference migration. For any other backend, see [Other backends](#other-backends).

## Pages

Add the ready-made pages to your routes:

```tsx
import { GroupPage, GroupsPage, ProfilePage, ProfilesPage } from "@digitalaidseattle/profile-management";

{ path: "people", element: <ProfilesPage /> },
{ path: "people/:id", element: <ProfilePage /> },
{ path: "groups", element: <GroupsPage /> },
{ path: "groups/:id", element: <GroupPage /> },
```

The lists link to `/people/:id` and `/groups/:id` by default. Use the `detailPath` prop to change this.

## Components

To build your own pages, use the components directly:

| Component | What it does |
|---|---|
| `ProfilesListCard` | People list with search, status and role filters, add, delete, import and export |
| `ProfileDetailCard` | A person's details with an Edit button |
| `ProfileDialog` | Add/edit form for a person |
| `ProfileGroups` | The groups a person belongs to, as chips |
| `GroupsListCard` | Group list with search, status filter, member counts, add and delete |
| `GroupDetailCard` | A group's details and members: add and remove members, edit their roles |
| `GroupDialog` | Add/edit form for a group |
| `ImportProfilesDialog` | CSV import with column mapping and a preview |

## Adding your own fields

Extend the types instead of adding generic "custom fields". Your venture owns the database, so add the columns there too.

```tsx
type Volunteer = Profile & { emergency_contact: string };

const extraFields = [{ name: "emergency_contact", label: "Emergency Contact", disabled: false }];

<ProfilesListCard
  extraColumns={[{ field: "emergency_contact", headerName: "Emergency Contact", flex: 1 }]}
  extraFields={extraFields}
/>

<ProfileDetailCard profile={volunteer} extraFields={extraFields}>
  <Typography>Emergency contact: {volunteer.emergency_contact}</Typography>   {/* your own content */}
</ProfileDetailCard>
```

- `extraColumns` takes MUI DataGrid column definitions.
- `extraFields` takes `InputOption`s from `@digitalaidseattle/mui`.
- `GroupsListCard`, `GroupDetailCard` and `GroupDialog` take the same props.

## Roles

- **Where roles live:** roles belong to a membership, so a person can be a `leader` in one group and a plain member in another.
- **Organization-wide roles:** for a role such as `admin`, create a group for the whole organization and give the role there.
- **Role list:** pass your venture's list as the third argument to `GroupService`. Other role names are then rejected. With no list, any role name can be typed.
- **Permissions:** the package stores and shows roles only. What each role is allowed to do stays in your app (for example, with `AuthGate`).

## CSV import and export

**Import** expects a header row. The dialog guesses each column from its header, for example "First Name", "first_name", "E-mail" or "Mobile", and you can change the guesses. The importable fields are Display Name, First Name, Last Name, Email, Phone, Location and Status (`active`/`inactive`; blank means active).

- People are matched to existing records by email, ignoring case. You choose whether matches are **skipped** or **updated**. Updates keep the current value wherever a cell is blank.
- Rows are not imported if they have a missing or invalid email, repeat an email already used earlier in the file, have no name, or have an unknown status. The preview shows the reason for each one.
- Roles and groups are not imported yet.

**Export** downloads the people currently shown, after search and filters, with their roles and groups. The file is UTF-8 and opens correctly in Excel. Cells starting with `=`, `+`, `-` or `@` get a leading `'`, so spreadsheet apps don't run them as formulas.

## Other backends

Implement these interfaces from `api/types.ts`. Each one extends `DataAccessObject` from `@digitalaidseattle/core`.

| Interface | Extra methods |
|---|---|
| `ProfileDao` | — |
| `GroupDao` | — (`getAll` and `getById` should fill `members`) |
| `MembershipsDao` | `findByGroupId`, `findGroupsByProfileId`, `findByGroupAndProfile` (returns `null` if not a member) |
| `AddressDao` | — |

Two behaviours the screens depend on:
- **Members are loaded with the group.** Group screens read `group.members`, so make sure `GroupDao` returns it.
- **Saves send plain columns only.** Remove embedded relations (`members`, `addresses`) before saving.

## Limits to know about

- **Large lists:** lists load everyone with `getAll` and filter in the browser. That's fine for hundreds of people; very large organizations would need server-side paging.
- **Missing records:** `SupabaseDAO.getById` in `@digitalaidseattle/supabase` throws, rather than returning `null`, when a record doesn't exist. Until that changes, opening a missing profile or group shows an error notification instead of "not found".

## Development

```bash
cd packages/profile-management
npx vitest run
```

Component tests run in jsdom. `vitest.config.mts` inlines MUI X, which imports its own CSS.
