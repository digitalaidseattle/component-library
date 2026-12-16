import { Identifier } from "@digitalaidseattle/core";
import { Group, GroupDao, GroupService, Membership, MembershipsDao, Profile } from "./types";
import { v4 as uuid } from 'uuid';

export class DefaultGroupService implements GroupService {

    dao: GroupDao;
    membershipDao: MembershipsDao;

    constructor(groupDao: GroupDao, membershipDao: MembershipsDao) {
        this.dao = groupDao;
        this.membershipDao = membershipDao
    }


    empty(): Group {
        return {
            id: uuid(),
            name: '',
            description: '',
            type: 'none',
            pic_url: null,
            searchKey: ''
        }
    }

    // fills fields missing from older documents and drops blank list entries
    normalize(group: Group): Group {
        const merged = { ...this.empty(), ...group };
        return {
            ...merged
        }
    }
    getAll(): Promise<Group[]> {
        return this.dao.getAll();
    }

    insert(group: Group): Promise<Group> {
        return this.dao.insert(group);
    }

    async save(group: Group): Promise<Group> {
        return this.dao.upsert(group);
    }

    async delete(group: Group): Promise<void> {
        return this.dao.delete(group.id!);
    }

    async getById(id: Identifier): Promise<Group | null> {
        return this.dao.getById(id);
    }

    // adds memberships to the group, skipping profiles that already belong to it
    async addMemberships(group: Group, memberships: Membership[]): Promise<Group | null> {
        const profileIds = new Set((group.memberships ?? []).map(m => m.profile_id));
        const toAdd: Membership[] = [];
        for (const membership of memberships) {
            if (!profileIds.has(membership.profile_id)) {
                profileIds.add(membership.profile_id);
                toAdd.push({
                    ...membership,
                    id: membership.id ?? uuid(),
                    group_id: group.id!,
                    roles: membership.roles ?? []
                });
            }
        }
        await this.membershipDao.batchInsert(toAdd);
        return this.dao.getById(group.id!);
    }

    async removeMemberships(group: Group, memberships: Membership[]): Promise<Group | null> {
        await Promise.all(memberships.map(m => this.membershipDao.delete(m.id!)));
        return this.dao.getById(group.id!);
    }

    async addProfiles(group: Group, profiles: Profile[], roles?: string[]): Promise<Group | null> {
        const currentProfileIds = new Set((group.memberships ?? []).map(m => m.profile_id));
        const memberships = profiles
            .filter(p => !currentProfileIds.has(p.id!))
            .map(p => (
                {
                    id: uuid(),
                    group_id: group.id!,
                    profile_id: p.id!,
                    roles: roles ?? []
                }
            ));
        await this.membershipDao.batchInsert(memberships);
        return this.dao.getById(group.id!);
    }

    async removeProfiles(group: Group, profiles: Profile[]): Promise<Group | null> {
        await Promise.all(profiles.map(async p => {
            const membership = await this.membershipDao.findByGroupAndProfile(group, p);
            await this.membershipDao.delete(membership.id!);
            // TODO implement a deleteByGroupAndProfile(group, p)
        }));
        return this.dao.getById(group.id!);
    }
}