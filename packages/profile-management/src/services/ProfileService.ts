import { Identifier } from "@digitalaidseattle/core";
import { v4 as uuid } from 'uuid';
import { Address, AddressDao, DEFAULT_PHONE_KEY, Group, MembershipsDao, Profile, ProfileDao, ProfileService } from "./types";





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
            phone: { [DEFAULT_PHONE_KEY]: '' },
            pic_url: '',
            searchKey: ''
        }
    }

    async getAll(): Promise<Profile[]> {
        return this.dao.getAll();
    }

    async getById(id: Identifier): Promise<Profile | null> {
        return this.dao.getById(id);
    }

    async insert(profile: Profile): Promise<Profile> {
        return this.dao.insert(profile);
    }

    async update(profileId: Identifier, profile: Partial<Profile>): Promise<Profile> {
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

    calculateSearchKey(profile: Partial<Profile>): string {
        const name = `${profile.first_name} ${profile.last_name}`;
        const email = profile.email || '';
        const phone = Object.values(profile.phone || {}).join(' ');
        return `${name} ${email} ${phone}`.toLowerCase();
    }
}