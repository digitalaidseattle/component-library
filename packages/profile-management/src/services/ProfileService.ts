import { Identifier } from "@digitalaidseattle/core";
import { Address, AddressDao, Group, GroupDao, MembershipsDao, Profile, ProfileDao, ProfileService } from "./types";
import { v4 as uuid } from 'uuid';

export class DefaultProfileService implements ProfileService {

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

    // fills fields missing from older documents and drops blank list entries
    normalize(profile: Profile): Profile {
        const merged = { ...this.empty(), ...profile };
        return {
            ...merged
        }
    }

    getById(id: Identifier): Promise<Profile | null> {
        return this.dao.getById(id);
    }

    insert(profile: Profile): Promise<Profile> {
        return this.dao.insert(profile);
    }

    update(profileId: Identifier, profile: Partial<Profile>): Promise<Profile> {
        return this.dao.update(profileId, profile);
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
        return this.membershipDao.findGroupsByProfileId(profile.id!);
    }
}