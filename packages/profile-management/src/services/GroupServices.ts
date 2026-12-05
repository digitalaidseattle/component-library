import { Identifier } from "@digitalaidseattle/core";
import { Group, GroupDao, GroupService, MembershipsDao, Profile } from "./types";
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
            pic_url: null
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


    async addProfiles(group: Group, profiles: Profile[], roles?: string[]): Promise<Group | null> {
        const currentMemberIds = new Set((group.members ?? []).map(m => m.id));
        const memberships = profiles
            .filter(p => !currentMemberIds.has(p.id))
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