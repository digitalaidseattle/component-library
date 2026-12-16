/**
 *  ProfileDao.tsx
 *
 *  @copyright 2026 Digital Aid Seattle
 *
 */

import { Configuration, FirestoreDao } from "@digitalaidseattle/firebase";
import { Profile } from "@digitalaidseattle/profile-management";

export class ProfileDao extends FirestoreDao<Profile> {
    private static instance: ProfileDao;

    public static getInstance(): ProfileDao {
        if (!this.instance) {
            this.instance = new ProfileDao(
                'profiles',
                Configuration.getInstance().client,
            );
        }
        return this.instance;
    }

}