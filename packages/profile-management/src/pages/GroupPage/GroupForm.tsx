/**
 * GroupForm.tsx
 * Data entry for a group: name and the group's memberships.
 */
import React, { useCallback, useContext, useEffect, useMemo, useState } from "react";

import { DeleteOutlined, PlusCircleOutlined } from "@ant-design/icons";
import {
    Autocomplete,
    Box,
    Button,
    Card,
    CardContent,
    CardHeader,
    Dialog,
    DialogActions,
    DialogContent,
    DialogTitle,
    Grid,
    IconButton,
    TextField,
    Toolbar,
    Tooltip,
    Typography
} from "@mui/material";
import { DataGrid, GridColDef, GridRowSelectionModel } from "@mui/x-data-grid";
import { UseFormReturn } from "react-hook-form";

import { LoadingContext, useNotifications } from "@digitalaidseattle/core";
import { Configuration } from "../../Configuration";
import { Group, Profile } from "../../services";

const memberColumns: GridColDef<Profile>[] = [
    { field: "first_name", headerName: "First Name", width: 150 },
    { field: "last_name", headerName: "Last Name", width: 150 },
    { field: "email", headerName: "Email", flex: 1, minWidth: 200 }
];

const profileLabel = (p: Profile) =>
    p.name || [p.first_name, p.last_name].filter(Boolean).join(' ') || p.email || String(p.id);

const AddMembersDialog: React.FC<{
    open: boolean,
    profiles: Profile[],
    fetching: boolean,
    excludeIds: Set<unknown>,
    onClose: () => void,
    onAdd: (profiles: Profile[]) => Promise<void>
}> = ({ open, profiles, fetching, excludeIds, onClose, onAdd }) => {
    const [selected, setSelected] = useState<Profile[]>([]);
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        if (open) {
            setSelected([]);
        }
    }, [open]);

    const options = useMemo(
        () => profiles.filter(p => !excludeIds.has(p.id)),
        [profiles, excludeIds]
    );

    const handleAdd = async () => {
        setSaving(true);
        try {
            await onAdd(selected);
            onClose();
        } finally {
            setSaving(false);
        }
    };

    return (
        <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
            <DialogTitle>Add Members</DialogTitle>
            <DialogContent>
                <Autocomplete
                    multiple
                    sx={{ mt: 1 }}
                    loading={fetching}
                    options={options}
                    value={selected}
                    onChange={(_e, value) => setSelected(value)}
                    getOptionLabel={profileLabel}
                    isOptionEqualToValue={(a, b) => a.id === b.id}
                    filterSelectedOptions
                    renderInput={(params) => (
                        <TextField {...params} label="Profiles" placeholder="Search profiles" />
                    )}
                />
            </DialogContent>
            <DialogActions>
                <Button onClick={onClose} sx={{ color: 'text.secondary' }}>Cancel</Button>
                <Button
                    variant="contained"
                    disabled={selected.length === 0 || saving}
                    onClick={handleAdd}>
                    Add
                </Button>
            </DialogActions>
        </Dialog>
    );
};

export const GroupForm: React.FC<{
    form: UseFormReturn<Group>,
    groupId?: string
}> = ({ form, groupId }) => {
    const { groupService, profileService } = Configuration.getInstance();
    const notifications = useNotifications();
    const { setLoading } = useContext(LoadingContext);

    const {
        register,
        watch,
        getValues,
        resetField,
        formState: { errors },
    } = form;

    const isNew = !groupId || groupId === 'new';
    // `memberships` has no input, but resetField ignores unregistered fields.
    // Register on every render because form.reset() clears registrations.
    register('memberships');
    const memberships = watch('memberships');

    const [profiles, setProfiles] = useState<Profile[]>([]);
    const [fetchingProfiles, setFetchingProfiles] = useState(false);
    const [selectedIds, setSelectedIds] = useState<unknown[]>([]);
    const [addOpen, setAddOpen] = useState(false);

    const loadProfiles = useCallback(() => {
        setFetchingProfiles(true);
        profileService.getAll()
            .then(setProfiles)
            .catch(err => {
                console.error('Error fetching profiles:', err);
                notifications.error('Error fetching profiles.');
            })
            .finally(() => setFetchingProfiles(false));
    }, []);

    useEffect(() => {
        loadProfiles();
    }, [loadProfiles]);

    const memberIds = useMemo(
        () => new Set<unknown>((memberships ?? []).map(m => m.profile_id)),
        [memberships]
    );

    // Memberships only reference profiles by id, so look up the details to display.
    // Memberships whose profile no longer exists are still listed so they can be removed.
    const members = useMemo<Profile[]>(() => {
        const profilesById = new Map(profiles.map(p => [p.id, p]));
        return (memberships ?? []).map(m => profilesById.get(m.profile_id) ?? {
            ...profileService.empty(),
            id: m.profile_id,
            name: 'Unknown profile',
            last_name: ''
        });
    }, [memberships, profiles]);

    // Memberships are persisted immediately (separate records), so update the
    // form's baseline for `memberships` without marking the form dirty.
    const applyMemberships = (updated: Group | null) => {
        resetField('memberships', { defaultValue: updated?.memberships ?? [] });
    };

    const handleOpenAdd = () => {
        loadProfiles(); // pick up profiles created since the page loaded
        setAddOpen(true);
    };

    const handleAddMembers = async (profiles: Profile[]) => {
        try {
            const updated = await groupService.addProfiles(getValues(), profiles);
            applyMemberships(updated);
            notifications.success(`${profiles.length} member(s) added.`);
        } catch (err) {
            console.error('Error adding members:', err);
            notifications.error('Sorry there was an error: ' + (err as Error).message);
            throw err;
        }
    };

    const handleRemoveMembers = async () => {
        const toRemove = members.filter(m => selectedIds.includes(m.id));
        if (toRemove.length === 0) {
            return;
        }
        if (!window.confirm(`Remove ${toRemove.length} member(s) from this group?`)) {
            return;
        }
        setLoading(true);
        try {
            const updated = await groupService.removeProfiles(getValues(), toRemove);
            applyMemberships(updated);
            setSelectedIds([]);
            notifications.success(`${toRemove.length} member(s) removed.`);
        } catch (err) {
            console.error('Error removing members:', err);
            notifications.error('Sorry there was an error: ' + (err as Error).message);
        } finally {
            setLoading(false);
        }
    };

    const handleRowSelection = (model: GridRowSelectionModel) => {
        if (model.type === 'include') {
            setSelectedIds([...model.ids]);
        } else {
            setSelectedIds(members.map(m => m.id).filter(id => !model.ids.has(id as string)));
        }
    };

    const MembersToolbar = () => (
        <Toolbar sx={{ gap: 2, backgroundColor: 'background.default' }}>
            <Tooltip title={isNew ? 'Save the group before adding members' : 'Add Members'}>
                <Box>
                    <IconButton color="primary" disabled={isNew} onClick={handleOpenAdd}>
                        <PlusCircleOutlined />
                    </IconButton>
                </Box>
            </Tooltip>
            <Tooltip title="Remove Member(s)">
                <Box>
                    <IconButton color="error"
                        disabled={selectedIds.length === 0}
                        onClick={handleRemoveMembers}>
                        <DeleteOutlined />
                    </IconButton>
                </Box>
            </Tooltip>
        </Toolbar>
    );

    return (
        <>
            <Card>
                <Grid container spacing={2}>
                    <Grid size={{ xs: 12, md: 6 }} margin={5}>
                        <TextField
                            fullWidth
                            type="text"
                            label="Name"
                            required
                            slotProps={{ inputLabel: { shrink: true } }}
                            {...register('name', { required: 'Group name is required' })}
                            error={!!errors.name}
                            helperText={errors.name?.message} />
                    </Grid>
                </Grid>
            </Card>

            <Card>
                <CardHeader title="Members" />
                <CardContent sx={{ width: '100%' }}>
                    {isNew &&
                        <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                            Save the group before adding members.
                        </Typography>}
                    <DataGrid
                        rows={members}
                        loading={fetchingProfiles}
                        columns={memberColumns}
                        getRowId={(row) => row.id as string}
                        showToolbar
                        slots={{ toolbar: MembersToolbar }}
                        checkboxSelection
                        rowSelectionModel={{ type: 'include', ids: new Set(selectedIds as string[]) }}
                        onRowSelectionModelChange={handleRowSelection}
                        disableRowSelectionOnClick
                        initialState={{
                            pagination: { paginationModel: { pageSize: 10 } },
                        }}
                        pageSizeOptions={[10, 25, 50]}
                        sx={{ width: '100%' }}
                    />
                </CardContent>
            </Card>

            <AddMembersDialog
                open={addOpen}
                profiles={profiles}
                fetching={fetchingProfiles}
                excludeIds={memberIds}
                onClose={() => setAddOpen(false)}
                onAdd={handleAddMembers}
            />
        </>
    );
}
