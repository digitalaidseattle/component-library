/**
 * GroupDetailCard.tsx
 *
 * @copyright Digital Aid Seattle 2026
 */
import React, { ReactNode, useEffect, useMemo, useState } from "react";

import { EditOutlined, TagsOutlined, UserAddOutlined, UserDeleteOutlined } from "@ant-design/icons";
import {
    Avatar, Card, CardContent, CardHeader, Chip, IconButton, List, ListItem,
    ListItemAvatar, ListItemText, Stack, Tooltip, Typography
} from "@mui/material";

import { Identifier, useNotifications } from "@digitalaidseattle/core";
import { ConfirmationDialog, InputOption } from "@digitalaidseattle/mui";
import { Group, Profile } from "../api";
import { Configuration } from "../services";
import { AddMembersDialog } from "./AddMembersDialog";
import { EditRolesDialog } from "./EditRolesDialog";
import { GroupDialog } from "./GroupDialog";
import { StatusChip } from "./StatusControls";

const message = (error: unknown) => error instanceof Error ? error.message : "Unknown error";

interface Props<T extends Group> {
    group: T;
    onChange?: (updated: T) => void;
    extraFields?: InputOption[];
    // venture-specific content, shown below the members
    children?: ReactNode;
}

export const GroupDetailCard = <T extends Group,>({
    group,
    onChange,
    extraFields = [],
    children
}: Props<T>) => {
    const groupService = Configuration.getInstance().getGroupService();
    const profileService = Configuration.getInstance().getProfileService();
    const notifications = useNotifications();

    const [editOpen, setEditOpen] = useState<boolean>(false);
    const [candidates, setCandidates] = useState<Profile[]>();
    const [toRemove, setToRemove] = useState<Profile>();
    const [rolesFor, setRolesFor] = useState<Profile>();
    const [roles, setRoles] = useState<Map<Identifier, string[]>>(new Map());

    const members = useMemo(() => [...(group.members ?? [])]
        .sort((a, b) => (a.name ?? '').localeCompare(b.name ?? '')),
        [group]);

    useEffect(() => {
        groupService.getMemberships(group)
            .then(memberships => setRoles(new Map(memberships.map(m => [m.profile_id, m.roles ?? []]))))
            .catch(error => console.error("Error fetching memberships:", error));
    }, [group]);

    function updated(reloaded: Group | null) {
        if (reloaded) {
            onChange?.(reloaded as T);
        }
    }

    function handleEdit(changed: T | null) {
        setEditOpen(false);
        if (changed) {
            groupService.save(changed)
                .then(saved => {
                    notifications.success(`Saved ${saved.name}.`);
                    // keep loaded members; save does not return embedded relations
                    onChange?.({ ...saved, members: group.members } as T);
                })
                .catch(error => {
                    console.error("Error saving group:", error);
                    notifications.error(`Failed to save group: ${message(error)}`);
                });
        }
    }

    function openAddMembers() {
        const memberIds = new Set(members.map(m => m.id));
        profileService.getAllActive()
            .then(active => setCandidates(active
                .filter(p => !memberIds.has(p.id))
                .sort((a, b) => (a.name ?? '').localeCompare(b.name ?? ''))))
            .catch(error => {
                console.error("Error fetching profiles:", error);
                notifications.error(`Failed to retrieve people: ${message(error)}`);
            });
    }

    function handleAddMembers(selected: Profile[], newRoles: string[]) {
        setCandidates(undefined);
        groupService.addProfiles(group, selected, newRoles)
            .then(reloaded => {
                notifications.success(selected.length === 1 ? `Added ${selected[0].name}.` : `Added ${selected.length} members.`);
                updated(reloaded);
            })
            .catch(error => {
                console.error("Error adding members:", error);
                notifications.error(`Failed to add members: ${message(error)}`);
            });
    }

    function handleRoles(newRoles: string[]) {
        const profile = rolesFor!;
        setRolesFor(undefined);
        groupService.setRoles(group, profile, newRoles)
            .then(membership => {
                setRoles(new Map(roles).set(profile.id!, membership.roles ?? []));
                notifications.success(`Updated roles for ${profile.name}.`);
            })
            .catch(error => {
                console.error("Error saving roles:", error);
                notifications.error(`Failed to save roles: ${message(error)}`);
            });
    }

    function handleRemove() {
        const profile = toRemove!;
        setToRemove(undefined);
        groupService.removeProfiles(group, [profile])
            .then(reloaded => {
                notifications.success(`Removed ${profile.name}.`);
                updated(reloaded);
            })
            .catch(error => {
                console.error("Error removing member:", error);
                notifications.error(`Failed to remove member: ${message(error)}`);
            });
    }

    return (
        <>
            <Card>
                <CardHeader
                    avatar={<Avatar src={group.pic_url ?? undefined} alt={group.name}>{group.name?.charAt(0)}</Avatar>}
                    title={<Typography variant="h5">{group.name}</Typography>}
                    subheader={<StatusChip status={group.status} />}
                    action={
                        <Tooltip title="Edit">
                            <IconButton aria-label="Edit" onClick={() => setEditOpen(true)}>
                                <EditOutlined />
                            </IconButton>
                        </Tooltip>
                    } />
                <CardContent>
                    <Stack gap={1}>
                        <Stack direction="row" gap={2}>
                            <Typography color="text.secondary" sx={{ minWidth: 120 }}>Type</Typography>
                            <Typography>{group.type || '—'}</Typography>
                        </Stack>
                        <Stack direction="row" gap={2}>
                            <Typography color="text.secondary" sx={{ minWidth: 120 }}>Description</Typography>
                            <Typography sx={{ whiteSpace: 'pre-wrap' }}>{group.description || '—'}</Typography>
                        </Stack>
                        <Stack direction="row" alignItems="center" sx={{ mt: 2 }}>
                            <Typography variant="h6" sx={{ flexGrow: 1 }}>Members ({members.length})</Typography>
                            <Tooltip title="Add members">
                                <IconButton color="primary" aria-label="Add members" onClick={openAddMembers}>
                                    <UserAddOutlined />
                                </IconButton>
                            </Tooltip>
                        </Stack>
                        {members.length === 0 &&
                            <Typography color="text.secondary">No members yet.</Typography>
                        }
                        <List dense>
                            {members.map(member =>
                                <ListItem key={member.id}
                                    secondaryAction={
                                        <Stack direction="row">
                                            <Tooltip title="Edit roles">
                                                <IconButton aria-label={`Edit roles for ${member.name}`} onClick={() => setRolesFor(member)}>
                                                    <TagsOutlined />
                                                </IconButton>
                                            </Tooltip>
                                            <Tooltip title="Remove from group">
                                                <IconButton edge="end" aria-label={`Remove ${member.name}`} onClick={() => setToRemove(member)}>
                                                    <UserDeleteOutlined />
                                                </IconButton>
                                            </Tooltip>
                                        </Stack>
                                    }>
                                    <ListItemAvatar>
                                        <Avatar src={member.pic_url ?? undefined} alt={member.name}>{member.name?.charAt(0)}</Avatar>
                                    </ListItemAvatar>
                                    <ListItemText primary={member.name} secondary={member.email} />
                                    <Stack direction="row" gap={0.5} sx={{ mr: 8 }}>
                                        {(roles.get(member.id!) ?? []).map(role =>
                                            <Chip key={role} size="small" label={role} />
                                        )}
                                    </Stack>
                                </ListItem>
                            )}
                        </List>
                        {children}
                    </Stack>
                </CardContent>
            </Card>
            <GroupDialog
                group={group}
                title={`Edit ${group.name}`}
                open={editOpen}
                extraFields={extraFields}
                onChange={handleEdit} />
            <AddMembersDialog
                open={candidates !== undefined}
                candidates={candidates ?? []}
                roleOptions={groupService.getRoles()}
                onSubmit={handleAddMembers}
                onCancel={() => setCandidates(undefined)} />
            <EditRolesDialog
                open={rolesFor !== undefined}
                title={`Roles for ${rolesFor?.name ?? ''} in ${group.name}`}
                roles={rolesFor ? roles.get(rolesFor.id!) ?? [] : []}
                options={groupService.getRoles()}
                onSubmit={handleRoles}
                onCancel={() => setRolesFor(undefined)} />
            <ConfirmationDialog
                title="Remove member"
                message={`Remove ${toRemove?.name ?? ''} from ${group.name}?`}
                open={toRemove !== undefined}
                handleConfirm={handleRemove}
                handleCancel={() => setToRemove(undefined)} />
        </>
    );
}
