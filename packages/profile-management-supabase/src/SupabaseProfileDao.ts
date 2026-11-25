/**
 *  SupabaseProfileDao.ts
 *
 *  @copyright 2026 Digital Aid Seattle
 *
 */
import { SupabaseClient } from "@supabase/supabase-js";

import { Profile, ProfileDao } from "@digitalaidseattle/profile-management";
import { SupabaseConfiguration, SupabaseDAO } from "@digitalaidseattle/supabase";
import { ProfileTables, resolveTables } from "./tables";

export class SupabaseProfileDao extends SupabaseDAO<Profile> implements ProfileDao {

    constructor(
        client: SupabaseClient = SupabaseConfiguration.getInstance().getSupabaseClient(),
        tables?: Partial<ProfileTables>
    ) {
        const names = resolveTables(tables);
        super(client, names.profile, { select: `*, addresses:${names.address}(*)` });
    }

    // embedded relations are not columns on the profile table
    mapEntity(entity: Partial<Profile>): any {
        const { addresses, ...json } = entity;
        return json;
    }
}
