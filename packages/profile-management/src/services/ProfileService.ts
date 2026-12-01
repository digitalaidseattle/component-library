import { Identifier } from "@digitalaidseattle/core";
import { Address, AddressDao, Group, MembershipsDao, Profile, ProfileDao } from "../api/types";
import { v4 as uuid } from 'uuid';
import { ImportRow, ImportSummary, toProfile } from "./profileImport";

export class ProfileService {

    dao: ProfileDao;
    addressDao: AddressDao;
    membershipDao: MembershipsDao;

    constructor(profileDao: ProfileDao, addressDao: AddressDao, membershipDao: MembershipsDao) {
        this.dao = profileDao;
        this.addressDao = addressDao;
        this.membershipDao = membershipDao;
    }

    empty(): Profile {
        return {
            id: uuid(),
            name: '',
            first_name: '',
            last_name: '',
            email: '',
            phone: '',
            location: '',
            pic_url: null,
            status: 'active'
        }
    }

    async getAll(): Promise<Profile[]> {
        return this.dao.getAll();
    }

    async getAllActive(): Promise<Profile[]> {
        return this.getAll()
            .then(profiles => profiles.filter(p => p.status === 'active'));
    }

    async getById(id: Identifier): Promise<Profile | null> {
        return this.dao.getById(id);
    }

    // fall back to "first last" when no display name is given
    withDisplayName(profile: Profile): Profile {
        if (profile.name?.trim()) {
            return profile;
        }
        return { ...profile, name: `${profile.first_name ?? ''} ${profile.last_name ?? ''}`.trim() };
    }

    async create(profile: Profile = this.empty()): Promise<Profile> {
        return this.dao.insert(this.withDisplayName(profile));
    }

    async save(profile: Profile): Promise<Profile> {
        // TODO compare addresses
        return this.dao.upsert(this.withDisplayName(profile));
    }

    // Saves checked import rows. Rows with errors or marked skip are not saved.
    async importProfiles(rows: ImportRow[]): Promise<ImportSummary> {
        const toSave = rows.filter(r => r.action === 'create' || r.action === 'update');
        const results = await Promise.allSettled(toSave.map(row => {
            const profile = this.withDisplayName(toProfile(row, this.empty()));
            return row.action === 'create' ? this.dao.insert(profile) : this.dao.upsert(profile);
        }));
        const saved = (action: string) => results.filter((r, i) => r.status === 'fulfilled' && toSave[i].action === action).length;
        results.forEach((r, i) => {
            if (r.status === 'rejected') {
                console.error(`Import failed for line ${toSave[i].line}:`, r.reason);
            }
        });
        return {
            created: saved('create'),
            updated: saved('update'),
            skipped: rows.length - toSave.length,
            failed: results.filter(r => r.status === 'rejected').length
        };
    }

    async delete(id: Identifier): Promise<void> {
        return this.dao.delete(id);
    }

    async addAddress(profile: Profile, address: Address): Promise<Profile | null> {
        await this.addressDao.insert({ ...address, profile_id: profile.id! });
        return this.dao.getById(profile.id!);
    }

    async removeAddress(profile: Profile, address: Address): Promise<Profile | null> {
        await this.addressDao.delete(address.id!);
        return this.dao.getById(profile.id!);
    }

    // each person's roles across all their groups
    async getRolesByProfile(): Promise<Map<Identifier, string[]>> {
        const memberships = await this.membershipDao.getAll();
        const byProfile = new Map<Identifier, Set<string>>();
        memberships.forEach(m => {
            const roles = byProfile.get(m.profile_id) ?? new Set<string>();
            (m.roles ?? []).forEach(r => roles.add(r));
            byProfile.set(m.profile_id, roles);
        });
        return new Map([...byProfile].map(([id, roles]) => [id, [...roles].sort()]));
    }

    async getGroups(profile: Profile): Promise<Group[]> {
        return this.membershipDao.findGroupsByProfileId(profile.id!);
    }
}
