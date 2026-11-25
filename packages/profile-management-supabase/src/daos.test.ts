/**
 *  daos.test.ts
 *
 *  @copyright 2026 Digital Aid Seattle
 *
 */
import { describe, expect, it } from 'vitest';
import { SupabaseClient } from '@supabase/supabase-js';
import { Group, Profile } from '@digitalaidseattle/profile-management';
import { SupabaseGroupDao } from './SupabaseGroupDao';
import { SupabaseMembershipDao } from './SupabaseMembershipDao';
import { SupabaseProfileDao } from './SupabaseProfileDao';
import { SupabaseAddressDao } from './SupabaseAddressDao';

type Call = { method: string, args: any[] };

// Records the query chain and resolves with the given response when awaited.
function fakeClient(response: { data: any, error: any }) {
    const calls: Call[] = [];
    const builder: any = new Proxy({}, {
        get(_target, method: string) {
            if (method === 'then') {
                return (resolve: any, reject: any) => Promise.resolve(response).then(resolve, reject);
            }
            return (...args: any[]) => {
                calls.push({ method, args });
                return builder;
            };
        }
    });
    const client = {
        from: (table: string) => {
            calls.push({ method: 'from', args: [table] });
            return builder;
        }
    } as unknown as SupabaseClient;
    return { client, calls };
}

const args = (calls: Call[], method: string) => calls.filter(c => c.method === method).map(c => c.args);

describe('Supabase profile DAOs', () => {

    it('uses default table names', () => {
        const { client } = fakeClient({ data: null, error: null });
        expect(new SupabaseProfileDao(client).tableName).toBe('profile');
        expect(new SupabaseGroupDao(client).tableName).toBe('profile_group');
        expect(new SupabaseMembershipDao(client).tableName).toBe('membership');
        expect(new SupabaseAddressDao(client).tableName).toBe('address');
    });

    it('accepts venture table names', () => {
        const { client } = fakeClient({ data: null, error: null });
        const dao = new SupabaseProfileDao(client, { profile: 'people', address: 'locations' });
        expect(dao.tableName).toBe('people');
        expect(dao.select).toBe('*, addresses:locations(*)');
    });

    it('profile save drops embedded addresses', async () => {
        const { client, calls } = fakeClient({ data: { id: 'p1' }, error: null });
        const dao = new SupabaseProfileDao(client);

        await dao.upsert({ id: 'p1', name: 'Ada', addresses: [] } as unknown as Profile);

        expect(args(calls, 'upsert')[0][0]).toEqual([{ id: 'p1', name: 'Ada' }]);
    });

    it('group mapper flattens memberships into members', async () => {
        const ada = { id: 'p1', name: 'Ada' };
        const { client } = fakeClient({
            data: [{ id: 'g1', name: 'Team A', memberships: [{ profile: ada }], addresses: [] }],
            error: null
        });
        const groups = await new SupabaseGroupDao(client).getAll();

        expect(groups[0].members).toEqual([ada]);
        expect((groups[0] as any).memberships).toBeUndefined();
    });

    it('group save drops embedded members', async () => {
        const { client, calls } = fakeClient({ data: { id: 'g1' }, error: null });

        await new SupabaseGroupDao(client)
            .upsert({ id: 'g1', name: 'Team A', members: [], addresses: [] } as unknown as Group);

        expect(args(calls, 'upsert')[0][0]).toEqual([{ id: 'g1', name: 'Team A' }]);
    });

    it('findByGroupId filters by group', async () => {
        const { client, calls } = fakeClient({ data: [{ id: 'm1' }], error: null });

        const found = await new SupabaseMembershipDao(client).findByGroupId('g1');

        expect(found).toEqual([{ id: 'm1' }]);
        expect(args(calls, 'eq')).toEqual([['group_id', 'g1']]);
    });

    it('findGroupsByProfileId returns the groups', async () => {
        const group = { id: 'g1', name: 'Team A' };
        const { client, calls } = fakeClient({ data: [{ group }], error: null });

        const groups = await new SupabaseMembershipDao(client).findGroupsByProfileId('p1');

        expect(groups).toEqual([group]);
        expect(args(calls, 'select')).toEqual([['group:profile_group(*)']]);
        expect(args(calls, 'eq')).toEqual([['profile_id', 'p1']]);
    });

    it('findByGroupAndProfile returns null when there is no membership', async () => {
        const { client, calls } = fakeClient({ data: null, error: null });

        const found = await new SupabaseMembershipDao(client)
            .findByGroupAndProfile({ id: 'g1' } as Group, { id: 'p1' } as Profile);

        expect(found).toBeNull();
        expect(args(calls, 'eq')).toEqual([['group_id', 'g1'], ['profile_id', 'p1']]);
    });

    it('membership queries throw on error', async () => {
        const { client } = fakeClient({ data: null, error: { message: 'boom' } });

        await expect(new SupabaseMembershipDao(client).findByGroupId('g1')).rejects.toThrow();
    });
});
