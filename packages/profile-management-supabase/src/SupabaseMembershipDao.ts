/**
 *  SupabaseMembershipDao.ts
 *
 *  @copyright 2026 Digital Aid Seattle
 *
 */
import { SupabaseClient } from "@supabase/supabase-js";

import { DataAccessOptions, Identifier } from "@digitalaidseattle/core";
import { Group, Membership, MembershipsDao, Profile } from "@digitalaidseattle/profile-management";
import { SupabaseConfiguration, SupabaseDAO } from "@digitalaidseattle/supabase";
import { ProfileTables, resolveTables } from "./tables";

export class SupabaseMembershipDao extends SupabaseDAO<Membership> implements MembershipsDao {

    groupTable: string;

    constructor(
        client: SupabaseClient = SupabaseConfiguration.getInstance().getSupabaseClient(),
        tables?: Partial<ProfileTables>
    ) {
        const names = resolveTables(tables);
        super(client, names.membership);
        this.groupTable = names.group;
    }

    async findByGroupId(groupId: Identifier, opts?: DataAccessOptions<Membership>): Promise<Membership[]> {
        const { data, error } = await this.client
            .from(this.tableName)
            .select(this.getSelect(opts!))
            .eq('group_id', groupId);
        if (error) {
            console.error('Failed to find memberships by group', error);
            throw new Error('Failed to find memberships by group');
        }
        return (data ?? []).map((json: any) => this.mapJson(json, opts));
    }

    async findGroupsByProfileId(profileId: Identifier): Promise<Group[]> {
        const { data, error } = await this.client
            .from(this.tableName)
            .select(`group:${this.groupTable}(*)`)
            .eq('profile_id', profileId);
        if (error) {
            console.error('Failed to find groups by profile', error);
            throw new Error('Failed to find groups by profile');
        }
        return (data ?? []).map((json: any) => json.group as Group);
    }

    async findByGroupAndProfile(group: Group, profile: Profile, opts?: DataAccessOptions<Membership>): Promise<Membership | null> {
        const { data, error } = await this.client
            .from(this.tableName)
            .select(this.getSelect(opts!))
            .eq('group_id', group.id!)
            .eq('profile_id', profile.id!)
            .maybeSingle();
        if (error) {
            console.error('Failed to find membership', error);
            throw new Error('Failed to find membership');
        }
        return data ? this.mapJson(data, opts) : null;
    }
}
