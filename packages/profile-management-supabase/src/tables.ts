/**
 *  tables.ts
 *
 *  @copyright 2026 Digital Aid Seattle
 *
 */

// Table names used by migrations/001_profile_management.sql.
// Ventures with existing tables can pass their own names to the DAO constructors.
export type ProfileTables = {
    profile: string;
    group: string;
    membership: string;
    address: string;
}

export const DEFAULT_TABLES: ProfileTables = {
    profile: 'profile',
    group: 'profile_group',
    membership: 'membership',
    address: 'address'
}

export function resolveTables(tables?: Partial<ProfileTables>): ProfileTables {
    return { ...DEFAULT_TABLES, ...tables };
}
