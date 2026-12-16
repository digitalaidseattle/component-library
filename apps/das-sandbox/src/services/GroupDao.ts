/**
 *  ProfileDao.tsx
 *
 *  @copyright 2026 Digital Aid Seattle
 *
 */

import { Configuration, FirestoreDao } from "@digitalaidseattle/firebase";
import { Membership, Group as PMGroup } from "@digitalaidseattle/profile-management";

// For this no document database
type Group = PMGroup & {
    memberships: Membership[];
}

export class GroupDao extends FirestoreDao<Group> {
    private static instance: GroupDao;

    public static getInstance(): GroupDao {
        if (!this.instance) {
            this.instance = new GroupDao(
                "groups",
                Configuration.getInstance().client,
                {
                    mapper: (json) => {
                        const entity = {
                            ...json,
                            due_date: json.due_date ? new Date(json.due_date) : undefined,
                        }
                        return entity;
                    }
                }
            );
        }
        return this.instance;
    }

}