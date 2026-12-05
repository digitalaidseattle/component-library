import { Identifier } from "@digitalaidseattle/core";
import { Address, Group, Profile, ProfileService } from "@digitalaidseattle/profile-management";
import { v4 as uuid } from 'uuid';
import { ProfileDao } from "./ProfileDao";
import { AddressDao } from "./AddressDao";

export class FirebaseProfileService implements ProfileService {

    dao: ProfileDao;
    addressDao: AddressDao;

    constructor(profileDao: ProfileDao, addressDao: AddressDao) {
        this.dao = profileDao;
        this.addressDao = addressDao;
    }

    normalize(profile: Profile): Profile {
        const merged = { ...this.empty(), ...profile };
        return {
            ...merged
        }
    }

    empty(): Profile {
        return {
            id: uuid(),
            name: '',
            first_name: '',
            last_name: 'none',
            email: '',
            phone: '',
            location: '',
            pic_url: ''
        }
    }

    async getAll(): Promise<Profile[]> {
        return this.dao.getAll();
    }

    insert(profile: Profile): Promise<Profile> {
        return this.dao.insert(profile);
    }

    update(profileId: Identifier, profile: Partial<Profile>): Promise<Profile> {
        return this.dao.update(profileId, profile);
    }

    getById(id: Identifier): Promise<Profile | null> {
        return this.dao.getById(id);
    }

    async save(profile: Profile): Promise<Profile> {
        // TODO compare addresses
        return this.dao.upsert(profile);
    }

    async delete(id: Identifier): Promise<void> {
        return this.dao.delete(id);
    }

    async addAddress(profile: Profile, address: Address): Promise<Profile | null> {
        return this.dao.getById(profile.id!);
    }

    async removeAddress(profile: Profile, address: Address): Promise<Profile | null> {
        await this.addressDao.delete(address.id!);
        return this.dao.getById(profile.id!);
    }

    async getGroups(profile: Profile): Promise<Group[]> {
        return []
    }
}