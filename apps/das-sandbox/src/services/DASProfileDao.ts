/**
 *  ProfileDao.tsx
 *
 *  @copyright 2026 Digital Aid Seattle
 *
 */

import { Profile } from "@digitalaidseattle/profile-management";
import { SuperhumanDao } from "@digitalaidseattle/superhuman";

export class DASProfileDao extends SuperhumanDao<Profile> {
    private static instance: DASProfileDao;

    public static getInstance(): DASProfileDao {
        if (!this.instance) {
            this.instance = new DASProfileDao(
                "24QYb2RP0g",
                "grid-4vzF6VuaPV",
                {
                    mapper: (json) => {
                        const values = json.values;
                        return {
                            id: json.id,
                            name: SuperhumanDao.removeBackTicks(values["Name"]),
                            email: SuperhumanDao.removeBackTicks(values["DAS email"]),
                            pic_url: values["Pic"] && values["Pic"].length > 0 ? values["Pic"][0].url : "",
                            // status: SuperhumanDao.removeBackTicks(values["Status"])
                        } as Profile
                    }
                }
            );
        }
        return this.instance;
    }

}