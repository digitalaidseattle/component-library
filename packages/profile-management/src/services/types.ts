/**
 * types.ts
 * 
 * @copyright 2025 Digital Aid Seattle
*/
import { DataAccessObject, DataAccessOptions, Entity, Identifier } from "@digitalaidseattle/core";

export type Profile = Entity & {
    name: string,
    first_name: string,
    last_name: string,
    email: string,
    phone: Record<string, string>,
    pic_url: string | null,
    addresses?: Address[];
    searchKey: string;
}

export type Group = Entity & {
    name: string;
    type: string;
    description: string;
    pic_url: string | null,

    memberships?: Membership[];
    addresses?: Address[];
    searchKey: string;
}

export type Membership = Entity & {
    profile_id: Identifier;
    group_id: Identifier;
    roles: string[];
}

export type Address = Entity & {
    type: string;
    profile_id: Identifier;
    group_id: Identifier;

    street_1: string;
    street_2: string;
    city: string;
    state: string;
    country: string;
    postal_code: string;
}

export interface ProfileDao extends DataAccessObject<Profile> { };

export interface GroupDao extends DataAccessObject<Group> { };

export interface MembershipsDao extends DataAccessObject<Membership> {
    findGroupsByProfileId(arg0: Identifier, opts?: DataAccessOptions<Membership>): Group[] | PromiseLike<Group[]>;
    findByGroupAndProfile(group: Group, profile: Profile, opts?: DataAccessOptions<Membership>): Promise<Membership>;
};

export interface AddressDao extends DataAccessObject<Membership> { };

export interface GroupService {
    normalize(group: Group): Group;
    empty(): Group;
    getAll(): Promise<Group[]>;
    getById(id: Identifier): Promise<Group | null>;
    save(group: Group): Promise<Group>;
    insert(group: Group): Promise<Group>;
    delete(group: Group): Promise<void>;
    addMemberships(group: Group, memberships: Membership[]): Promise<Group | null>;
    removeMemberships(group: Group, memberships: Membership[]): Promise<Group | null>;
    addProfiles(group: Group, profiles: Profile[], roles?: string[]): Promise<Group | null>;
    removeProfiles(group: Group, profiles: Profile[]): Promise<Group | null>;
};

// key of the phone number edited in the ProfileForm
export const DEFAULT_PHONE_KEY = 'phone';

export interface ProfileService {
    empty(): Profile;
    getAll(): Promise<Profile[]>;
    getById(id: Identifier): Promise<Profile | null>;
    save(profile: Profile): Promise<Profile>;
    insert(profile: Profile): Promise<Profile>;
    update(profileId: Identifier, profile: Partial<Profile>): Promise<Profile>;
    delete(id: Identifier): Promise<void>;
    addAddress(profile: Profile, address: Address): Promise<Profile | null>;
    removeAddress(profile: Profile, address: Address): Promise<Profile | null>;
    getGroups(profile: Profile): Promise<Group[]>;
}