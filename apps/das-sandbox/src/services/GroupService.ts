import { Group, GroupService, Profile } from '@digitalaidseattle/profile-management';
import { v4 as uuid } from 'uuid';
import { GroupDao } from './GroupDao';
import { Identifier } from '@digitalaidseattle/core';

export class FirebaseGroupService implements GroupService {

    dao: GroupDao;

    constructor(groupDao: GroupDao) {
        this.dao = groupDao;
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
    normalize(debrief: Group): Group {
        const merged = { ...this.empty(), ...debrief };
        return {
            ...merged
        }
    }

    getAll(): Promise<Group[]> {
        return this.dao.getAll();
    }

    getById(id: Identifier): Promise<Group | null> {
        return this.dao.getById(id);
    }

    insert(group: Group): Promise<Group> {
        return this.dao.insert({
            ...group,
            memberships: []
        });
    }

    async save(group: Group): Promise<Group> {
        return this.dao.upsert({
            ...group,
            memberships: []
        });
    }

    async delete(group: Group): Promise<void> {
        return this.dao.delete(group.id!);
    }

    async addProfiles(group: Group, profiles: Profile[], roles?: string[]): Promise<Group | null> {
        // const currentMemberIds = new Set((group.members ?? []).map(m => m.id));
        // const memberships = profiles
        //     .filter(p => !currentMemberIds.has(p.id))
        //     .map(p => (
        //         {
        //             id: uuid(),
        //             group_id: group.id!,
        //             profile_id: p.id!,
        //             roles: roles ?? []
        //         }
        //     ));
        // await this.membershipDao.batchInsert(memberships);
        return this.dao.getById(group.id!);
    }

    async removeProfiles(group: Group, profiles: Profile[]): Promise<Group | null> {
        // await Promise.all(profiles.map(async p => {
        //     const membership = await this.membershipDao.findByGroupAndProfile(group, p);
        //     await this.membershipDao.delete(membership.id!);
        //     // TODO implement a deleteByGroupAndProfile(group, p)
        // }));
        return this.dao.getById(group.id!);
    }
}