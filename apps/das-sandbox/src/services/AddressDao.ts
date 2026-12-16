/**
 *  ProfileDao.tsx
 *
 *  @copyright 2026 Digital Aid Seattle
 *
 */

import { Configuration, FirestoreDao } from "@digitalaidseattle/firebase";
import { Address } from "@digitalaidseattle/profile-management";

export class AddressDao extends FirestoreDao<Address> {
    private static instance: AddressDao;

    public static getInstance(): AddressDao {
        if (!this.instance) {
            this.instance = new AddressDao(
                'addresses',
                Configuration.getInstance().client,
            );
        }
        return this.instance;
    }

}