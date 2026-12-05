
/**
 *  Configuration.ts
 *
 *  @copyright 2026 Digital Aid Seattle
 *
 */

// Avoid importing from the monorepo package to prevent TypeScript "rootDir" errors.
// Provide a lightweight local declaration for the DataAccessObject used here.
import { GroupService, ProfileService } from "./services";

export type ConfigurationProps = {
    profileService: ProfileService;
    groupService: GroupService;
}

export class Configuration {

    private static instance: Configuration;

    public static getInstance(): Configuration {
        if (!Configuration.instance) {
            throw new Error('Profile Management System needs to be configured.');
        }
        return Configuration.instance;
    }

    static props(props: ConfigurationProps) {
        Configuration.instance = new Configuration(props);
    }

    profileService: ProfileService;
    groupService: GroupService;

    private constructor(props: ConfigurationProps) {
        this.groupService = props.groupService;
        this.profileService = props.profileService;
    }

    getProfileService(): ProfileService {
        return this.profileService;
    }

    getGroupService(): GroupService {
        return this.groupService;
    }

}