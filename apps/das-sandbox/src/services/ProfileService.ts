import { Identifier } from "@digitalaidseattle/core";
import { Address, DEFAULT_PHONE_KEY, Group, Profile, ProfileService } from "@digitalaidseattle/profile-management";
import { v4 as uuid } from 'uuid';
import { ProfileDao } from "./ProfileDao";

export class FirebaseProfileService implements ProfileService {

    dao: ProfileDao;

    constructor(profileDao: ProfileDao) {
        this.dao = profileDao;
    }

    empty(): Profile {
        return {
            id: uuid(),
            name: '',
            first_name: '',
            last_name: 'none',
            email: '',
            phone: { [DEFAULT_PHONE_KEY]: '' },
            pic_url: '',
            searchKey: ''
        }
    }

    async getAll(): Promise<Profile[]> {
        return this.dao.getAll();
    }

    getById(id: Identifier): Promise<Profile | null> {
        return this.dao.getById(id);
    }


    insert(profile: Profile): Promise<Profile> {
        return this.dao.insert({ ...profile, searchKey: this.calculateSearchKey(profile) });
    }

    update(profileId: Identifier, profile: Partial<Profile>): Promise<Profile> {
        return this.dao.update(profileId, { ...profile, searchKey: this.calculateSearchKey(profile) });
    }

    save(profile: Profile): Promise<Profile> {
        return this.dao.upsert({ ...profile, searchKey: this.calculateSearchKey(profile) });
    }

    async delete(id: Identifier): Promise<void> {
        // TODO delete/update addresses, memberships
        return this.dao.delete(id);
    }

    async addAddress(profile: Profile, address: Address): Promise<Profile | null> {
        return this.dao
            .update(
                profile.id!,
                { addresses: [...(profile.addresses || []), address] }
            );
    }

    async removeAddress(profile: Profile, address: Address): Promise<Profile | null> {
        return this.dao
            .update(
                profile.id!,
                { addresses: (profile.addresses || []).filter(a => a.id !== address.id) }
            );
    }

    async getGroups(_profile: Profile): Promise<Group[]> {
        return []
    }

    calculateSearchKey(profile: Partial<Profile>): string {
        const name = `${profile.first_name} ${profile.last_name}`;
        const email = profile.email || '';
        const phone = Object.values(profile.phone || {}).join(' ');
        return `${name} ${email} ${phone}`.toLowerCase();
    }
}