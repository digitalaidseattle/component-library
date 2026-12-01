import { Identifier } from "@digitalaidseattle/core";
import { Group, GroupDao, Membership, MembershipsDao, Profile } from "../api/types";
import { v4 as uuid } from 'uuid';

export class GroupService {

    dao: GroupDao;
    membershipDao: MembershipsDao;
    // the venture's role list; empty means any role name is allowed
    roles: string[];

    constructor(groupDao: GroupDao, membershipDao: MembershipsDao, roles: string[] = []) {
        this.dao = groupDao;
        this.membershipDao = membershipDao
        this.roles = roles;
    }

    getRoles(): string[] {
        return [...this.roles];
    }

    // trims, drops blanks and duplicates; rejects roles not in the venture's list
    normalizeRoles(roles: string[]): string[] {
        const cleaned = [...new Set(roles.map(r => r.trim()).filter(r => r.length > 0))];
        if (this.roles.length > 0) {
            const unknown = cleaned.filter(r => !this.roles.includes(r));
            if (unknown.length > 0) {
                throw new Error(`Unknown role: ${unknown.join(', ')}`);
            }
        }
        return cleaned;
    }

    empty(): Group {
        return {
            id: uuid(),
            name: '',
            description: '',
            type: 'none',
            pic_url: null,
            status: 'active'
        }
    }

    async getAll(): Promise<Group[]> {
        return this.dao.getAll();
    }

    async getById(id: Identifier): Promise<Group | null> {
        return this.dao.getById(id);
    }

    validate(group: Group): void {
        if (!group.name?.trim()) {
            throw new Error('Group name is required.');
        }
    }

    async create(group: Group = this.empty()): Promise<Group> {
        this.validate(group);
        return this.dao.insert(group);
    }

    async save(group: Group): Promise<Group> {
        // TODO save members & addresses
        this.validate(group);
        return this.dao.upsert(group);
    }

    async delete(group: Group): Promise<void> {
        return this.dao.delete(group.id!);
    }

    async getMemberships(group: Group): Promise<Membership[]> {
        return this.membershipDao.findByGroupId(group.id!);
    }

    async addProfiles(group: Group, profiles: Profile[], roles?: string[]): Promise<Group | null> {
        const memberRoles = this.normalizeRoles(roles ?? []);
        const current = await this.membershipDao.findByGroupId(group.id!);
        const currentMemberIds = current.map(m => m.profile_id);
        const memberships = profiles
            .filter(p => !currentMemberIds.includes(p.id!))
            .map(p => (
                {
                    id: uuid(),
                    group_id: group.id!,
                    profile_id: p.id!,
                    roles: memberRoles
                }
            ));
        if (memberships.length > 0) {
            await this.membershipDao.batchInsert(memberships);
        }
        return this.dao.getById(group.id!);
    }

    async setRoles(group: Group, profile: Profile, roles: string[]): Promise<Membership> {
        const cleaned = this.normalizeRoles(roles);
        const membership = await this.membershipDao.findByGroupAndProfile(group, profile);
        if (!membership) {
            throw new Error(`${profile.name} is not a member of ${group.name}.`);
        }
        return this.membershipDao.update(membership.id!, { roles: cleaned });
    }

    async removeProfiles(group: Group, profiles: Profile[]): Promise<Group | null> {
        // TODO implement a deleteByGroupAndProfile(group, p)
        await Promise.all(profiles.map(async p => {
            const membership = await this.membershipDao.findByGroupAndProfile(group, p);
            if (membership) {
                await this.membershipDao.delete(membership.id!);
            }
        }));
        return this.dao.getById(group.id!);
    }
}
