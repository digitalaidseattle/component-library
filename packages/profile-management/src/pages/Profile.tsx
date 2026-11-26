/**
 * Profile.tsx
 *
 * @copyright Digital Aid Seattle 2026
 */
import React, { useEffect, useState } from "react";

import { HomeOutlined } from "@ant-design/icons";
import { Breadcrumbs, IconButton, Typography } from "@mui/material";
import { NavLink, useParams } from "react-router-dom";

import { useNotifications } from "@digitalaidseattle/core";
import { Profile } from "../api";
import { ProfileDetailCard } from "../components/ProfileDetailCard";
import { ProfileGroups } from "../components/ProfileGroups";
import { Configuration } from "../services";

export const ProfilePage: React.FC = () => {
    const profileService = Configuration.getInstance().getProfileService();
    const notifications = useNotifications();

    const { id } = useParams();
    const [profile, setProfile] = useState<Profile | null>();

    useEffect(() => {
        if (id) {
            profileService.getById(id)
                .then(found => setProfile(found))
                .catch(error => {
                    console.error("Error fetching profile:", error);
                    notifications.error(`Failed to retrieve profile: ${error instanceof Error ? error.message : "Unknown error"}`);
                    setProfile(null);
                });
        }
    }, [id]);

    return (
        <>
            <Breadcrumbs aria-label="breadcrumb">
                <NavLink to="/" ><IconButton size="medium"><HomeOutlined /></IconButton></NavLink>
                <NavLink to=".." relative="path">People</NavLink>
                <Typography color="text.primary">{profile?.name ?? 'Profile'}</Typography>
            </Breadcrumbs>
            {profile &&
                <ProfileDetailCard profile={profile} onChange={setProfile}>
                    <ProfileGroups profile={profile} />
                </ProfileDetailCard>
            }
            {profile === null &&
                <Typography>Profile not found.</Typography>
            }
        </>
    );
};
