/**
 *  SupabaseGroupDao.ts
 *
 *  @copyright 2026 Digital Aid Seattle
 *
 */
import { SupabaseClient } from "@supabase/supabase-js";

import { Group, GroupDao } from "@digitalaidseattle/profile-management";
import { SupabaseConfiguration, SupabaseDAO } from "@digitalaidseattle/supabase";
import { ProfileTables, resolveTables } from "./tables";

export class SupabaseGroupDao extends SupabaseDAO<Group> implements GroupDao {

    constructor(
        client: SupabaseClient = SupabaseConfiguration.getInstance().getSupabaseClient(),
        tables?: Partial<ProfileTables>
    ) {
        const names = resolveTables(tables);
        super(client, names.group, {
            select: `*, memberships:${names.membership}(profile:${names.profile}(*)), addresses:${names.address}(*)`,
            mapper: (json: any) => {
                const { memberships, ...group } = json;
                return {
                    ...group,
                    members: (memberships ?? []).map((m: any) => m.profile)
                } as Group;
            }
        });
    }

    // embedded relations are not columns on the group table
    mapEntity(entity: Partial<Group>): any {
        const { members, addresses, memberships, ...json } = entity as any;
        return json;
    }
}
