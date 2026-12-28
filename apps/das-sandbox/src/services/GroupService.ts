import { Group, GroupService, Membership, Profile } from '@digitalaidseattle/profile-management';
import { v4 as uuid } from 'uuid';
import { GroupDao } from './GroupDao';
import { Identifier } from '@digitalaidseattle/core';

export class FirebaseGroupService implements GroupService {

    dao: GroupDao;

    constructor(groupDao: GroupDao) {
        this.dao = groupDao;
    }

    addMemberships(group: Group, memberships: Membership[]): Promise<Group | null> {
        console.log('addMemberships', group, memberships);
        throw new Error('Method not implemented.');
    }
    removeMemberships(group: Group, memberships: Membership[]): Promise<Group | null> {
        console.log('removeMemberships', group, memberships);
        throw new Error('Method not implemented.');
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
            memberships: group.memberships ?? []
        });
    }

    async save(group: Group): Promise<Group> {
        return this.dao.upsert({
            ...group,
            memberships: group.memberships ?? []
        });
    }

    async delete(group: Group): Promise<void> {
        return this.dao.delete(group.id!);
    }

    async addProfiles(group: Group, profiles: Profile[], roles?: string[]): Promise<Group | null> {
        const currentMemberIds = new Set((group.memberships ?? []).map(m => m.profile_id));
        const newMemberships = profiles
            .filter(p => !currentMemberIds.has(p.id!))
            .map(p => (
                {
                    id: uuid(),
                    group_id: group.id!,
                    profile_id: p.id!,
                    roles: roles ?? []
                }
            ));
        return this.dao.update(group.id!, {
            memberships: [...(group.memberships ?? []), ...newMemberships]
        });
    }

    async removeProfiles(group: Group, profiles: Profile[]): Promise<Group | null> {
        const profileIdsToRemove = new Set(profiles.map(p => p.id!));
        const updatedMemberships = (group.memberships ?? [])
            .filter(m => !profileIdsToRemove.has(m.profile_id));
        return this.dao
            .update(group.id!, { memberships: updatedMemberships });
    }
}