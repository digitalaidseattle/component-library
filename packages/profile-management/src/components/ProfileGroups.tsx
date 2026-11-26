/**
 * ProfileGroups.tsx
 *
 * @copyright Digital Aid Seattle 2026
 */
import React, { useEffect, useState } from "react";

import { Chip, Stack, Typography } from "@mui/material";
import { useNavigate } from "react-router-dom";

import { Group, Profile } from "../api";
import { Configuration } from "../services";

interface Props {
    profile: Profile;
    // where group chips link to; pass "" for chips that don't link
    groupPath?: string;
}

// The groups a person belongs to, as chips.
export const ProfileGroups: React.FC<Props> = ({ profile, groupPath = "groups" }) => {
    const profileService = Configuration.getInstance().getProfileService();
    const navigate = useNavigate();
    const [groups, setGroups] = useState<Group[]>();

    useEffect(() => {
        profileService.getGroups(profile)
            .then(found => setGroups([...found].sort((a, b) => (a.name ?? '').localeCompare(b.name ?? ''))))
            .catch(error => {
                console.error("Error fetching groups:", error);
                setGroups([]);
            });
    }, [profile.id]);

    return (
        <Stack direction="row" gap={2} sx={{ mt: 1 }}>
            <Typography color="text.secondary" sx={{ minWidth: 120 }}>Groups</Typography>
            <Stack direction="row" gap={1} flexWrap="wrap">
                {groups && groups.length === 0 && <Typography>—</Typography>}
                {(groups ?? []).map(group =>
                    <Chip key={group.id}
                        size="small"
                        label={group.name}
                        onClick={groupPath ? () => navigate(`/${groupPath}/${group.id}`) : undefined} />
                )}
            </Stack>
        </Stack>
    );
}
