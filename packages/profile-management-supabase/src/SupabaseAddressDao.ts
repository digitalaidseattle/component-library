/**
 *  SupabaseAddressDao.ts
 *
 *  @copyright 2026 Digital Aid Seattle
 *
 */
import { SupabaseClient } from "@supabase/supabase-js";

import { Address, AddressDao } from "@digitalaidseattle/profile-management";
import { SupabaseConfiguration, SupabaseDAO } from "@digitalaidseattle/supabase";
import { ProfileTables, resolveTables } from "./tables";

export class SupabaseAddressDao extends SupabaseDAO<Address> implements AddressDao {

    constructor(
        client: SupabaseClient = SupabaseConfiguration.getInstance().getSupabaseClient(),
        tables?: Partial<ProfileTables>
    ) {
        super(client, resolveTables(tables).address);
    }
}
