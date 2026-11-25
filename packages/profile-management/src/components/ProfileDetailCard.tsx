/**
 * ProfileDetailCard.tsx
 *
 * @copyright Digital Aid Seattle 2026
 */
import React, { ReactNode, useState } from "react";

import { EditOutlined } from "@ant-design/icons";
import { Avatar, Card, CardContent, CardHeader, IconButton, Stack, Tooltip, Typography } from "@mui/material";

import { useNotifications } from "@digitalaidseattle/core";
import { InputOption } from "@digitalaidseattle/mui";
import { Profile } from "../api";
import { Configuration } from "../services";
import { ProfileDialog } from "./ProfileDialog";
import { StatusChip } from "./ProfilesListCard";

const DETAILS: { field: keyof Profile, label: string }[] = [
    { field: 'first_name', label: 'First Name' },
    { field: 'last_name', label: 'Last Name' },
    { field: 'email', label: 'Email' },
    { field: 'phone', label: 'Phone' },
    { field: 'location', label: 'Location' }
];

interface Props<T extends Profile> {
    profile: T;
    onChange?: (updated: T) => void;
    extraFields?: InputOption[];
    // venture-specific content, shown below the base details
    children?: ReactNode;
}

export const ProfileDetailCard = <T extends Profile,>({
    profile,
    onChange,
    extraFields = [],
    children
}: Props<T>) => {
    const profileService = Configuration.getInstance().getProfileService();
    const notifications = useNotifications();
    const [editOpen, setEditOpen] = useState<boolean>(false);

    function handleEdit(changed: T | null) {
        setEditOpen(false);
        if (changed) {
            profileService.save(changed)
                .then(saved => {
                    notifications.success(`Saved ${saved.name}.`);
                    onChange?.(saved as T);
                })
                .catch(error => {
                    console.error("Error saving profile:", error);
                    notifications.error(`Failed to save profile: ${error instanceof Error ? error.message : "Unknown error"}`);
                });
        }
    }

    return (
        <>
            <Card>
                <CardHeader
                    avatar={<Avatar src={profile.pic_url ?? undefined} alt={profile.name}>{profile.name?.charAt(0)}</Avatar>}
                    title={<Typography variant="h5">{profile.name}</Typography>}
                    subheader={<StatusChip status={profile.status} />}
                    action={
                        <Tooltip title="Edit">
                            <IconButton aria-label="Edit" onClick={() => setEditOpen(true)}>
                                <EditOutlined />
                            </IconButton>
                        </Tooltip>
                    } />
                <CardContent>
                    <Stack gap={1}>
                        {DETAILS.map(({ field, label }) =>
                            <Stack key={field} direction="row" gap={2}>
                                <Typography color="text.secondary" sx={{ minWidth: 120 }}>{label}</Typography>
                                <Typography>{(profile[field] as string) || '—'}</Typography>
                            </Stack>
                        )}
                        {children}
                    </Stack>
                </CardContent>
            </Card>
            <ProfileDialog
                profile={profile}
                title={`Edit ${profile.name}`}
                open={editOpen}
                extraFields={extraFields}
                onChange={handleEdit} />
        </>
    );
}
