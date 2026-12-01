/**
 * ProfilesListCard.tsx
 *
 * @copyright Digital Aid Seattle 2026
 */
import React, { useEffect, useMemo, useState } from "react";

import { DeleteOutlined, DownloadOutlined, PlusCircleOutlined, UploadOutlined } from "@ant-design/icons";
import {
    Box, Card, CardContent, CardHeader, Chip, FormControl, IconButton, InputLabel,
    MenuItem, Select, Stack, TextField, Tooltip
} from "@mui/material";
import { DataGrid, GridColDef, GridRowParams, GridRowSelectionModel } from "@mui/x-data-grid";
import { useNavigate } from "react-router-dom";

import { Identifier, LoadingContext, useNotifications } from "@digitalaidseattle/core";
import { ConfirmationDialog, InputOption } from "@digitalaidseattle/mui";
import { Profile } from "../api";
import { Configuration, ImportRow, profilesToRows, toCsv } from "../services";
import { ImportProfilesDialog } from "./ImportProfilesDialog";
import { ProfileDialog } from "./ProfileDialog";
import { matchesStatus, StatusChip, StatusFilter, StatusFilterSelect } from "./StatusControls";

const message = (error: unknown) => error instanceof Error ? error.message : "Unknown error";

export function downloadCsv(fileName: string, csv: string) {
    // the BOM tells Excel the file is UTF-8
    const url = URL.createObjectURL(new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    link.click();
    URL.revokeObjectURL(url);
}

export function matchesSearch(profile: Profile, search: string): boolean {
    const term = search.trim().toLowerCase();
    if (!term) {
        return true;
    }
    return [profile.name, profile.first_name, profile.last_name, profile.email, profile.phone]
        .some(value => (value ?? '').toLowerCase().includes(term));
}

interface Props {
    title?: string;
    detailPath?: string;
    // venture-specific columns and dialog fields, shown after the base ones
    extraColumns?: GridColDef<Profile>[];
    extraFields?: InputOption[];
}

export const ProfilesListCard: React.FC<Props> = ({
    title = "People",
    detailPath = "people",
    extraColumns = [],
    extraFields = []
}) => {

    const profileService = Configuration.getInstance().getProfileService();
    const groupService = Configuration.getInstance().getGroupService();

    const notifications = useNotifications();
    const navigate = useNavigate();
    const { loading, setLoading } = React.useContext(LoadingContext);
    const [profiles, setProfiles] = useState<Profile[]>([]);
    const [selectedIds, setSelectedIds] = useState<string[]>([]);
    const [search, setSearch] = useState<string>('');
    const [statusFilter, setStatusFilter] = useState<StatusFilter>('active');
    const [rolesByProfile, setRolesByProfile] = useState<Map<Identifier, string[]>>(new Map());
    const [roleFilter, setRoleFilter] = useState<string>('');
    const [newProfile, setNewProfile] = useState<Profile>();
    const [confirmOpen, setConfirmOpen] = useState<boolean>(false);
    const [importOpen, setImportOpen] = useState<boolean>(false);

    useEffect(() => {
        fetchData();
    }, []);

    const rows = useMemo(() => profiles
        .filter(p => matchesStatus(p, statusFilter))
        .filter(p => matchesSearch(p, search))
        .filter(p => !roleFilter || (rolesByProfile.get(p.id!) ?? []).includes(roleFilter)),
        [profiles, search, statusFilter, roleFilter, rolesByProfile]);

    // the venture's role list, or else every role in use
    const roleOptions = useMemo(() => {
        const configured = groupService.getRoles();
        if (configured.length > 0) {
            return configured;
        }
        return [...new Set([...rolesByProfile.values()].flat())].sort();
    }, [rolesByProfile]);

    function fetchData() {
        setLoading(true);
        Promise
            .all([profileService.getAll(), profileService.getRolesByProfile()])
            .then(([data, roles]) => {
                setProfiles(data);
                setRolesByProfile(roles);
            })
            .catch(error => {
                console.error("Error fetching profiles:", error);
                notifications.error(`Failed to retrieve profiles: ${message(error)}`);
            })
            .finally(() => setLoading(false));
    }

    const handleRowDoubleClick = (params: GridRowParams<Profile>) => {
        if (params.row.id) {
            navigate(`/${detailPath}/${params.row.id}`);
        }
    };

    const handleDelete = () => {
        setConfirmOpen(false);
        setLoading(true);
        Promise
            .all(selectedIds.map(id => profileService.delete(id)))
            .then(() => {
                setSelectedIds([]);
                fetchData();
                notifications.success(selectedIds.length === 1 ? "Profile deleted." : "Profiles deleted.");
            })
            .catch(error => {
                console.error("Error deleting profiles:", error);
                notifications.error(`Failed to delete profiles: ${message(error)}`);
            })
            .finally(() => setLoading(false));
    }

    const handleNewProfile = (created: Profile | null) => {
        setNewProfile(undefined);
        if (created) {
            setLoading(true);
            profileService.create(created)
                .then(saved => {
                    notifications.success(`Added ${saved.name}.`);
                    fetchData();
                })
                .catch(error => {
                    console.error("Error adding profile:", error);
                    notifications.error(`Failed to add profile: ${message(error)}`);
                })
                .finally(() => setLoading(false));
        }
    }

    const handleImport = (importRows: ImportRow[]) => {
        setImportOpen(false);
        setLoading(true);
        profileService.importProfiles(importRows)
            .then(({ created, updated, skipped, failed }) => {
                const summary = `Imported: ${created} new, ${updated} updated, ${skipped} skipped.`;
                if (failed > 0) {
                    notifications.error(`${summary} ${failed} could not be saved.`);
                } else {
                    notifications.success(summary);
                }
                fetchData();
            })
            .catch(error => {
                console.error("Error importing profiles:", error);
                notifications.error(`Failed to import: ${message(error)}`);
            })
            .finally(() => setLoading(false));
    }

    // exports the people currently shown, with their roles and groups
    const handleExport = () => {
        groupService.getAll()
            .then(groups => {
                const groupsByProfile = new Map<Identifier, string[]>();
                groups.forEach(group => (group.members ?? []).forEach(member => {
                    groupsByProfile.set(member.id!, [...(groupsByProfile.get(member.id!) ?? []), group.name]);
                }));
                const date = new Date().toISOString().slice(0, 10);
                downloadCsv(`people-${date}.csv`, toCsv(profilesToRows(rows, rolesByProfile, groupsByProfile)));
            })
            .catch(error => {
                console.error("Error exporting profiles:", error);
                notifications.error(`Failed to export: ${message(error)}`);
            });
    }

    function handleRowSelection(model: GridRowSelectionModel) {
        if (model) {
            if (model.type === "include") {
                setSelectedIds([...model.ids as unknown as string[]]);
            } else {
                const selected = rows
                    .map(elem => elem.id as string)
                    .filter(id => !model.ids.has(id));
                setSelectedIds(selected);
            }
        }
    }

    const columns: GridColDef<Profile>[] = [
        { field: "name", headerName: "Name", flex: 1, minWidth: 160 },
        { field: "first_name", headerName: "First Name" },
        { field: "last_name", headerName: "Last Name" },
        { field: "email", headerName: "Email", flex: 1, minWidth: 200 },
        { field: "phone", headerName: "Phone" },
        {
            field: "roles",
            headerName: "Roles",
            flex: 1,
            minWidth: 140,
            valueGetter: (_value, row) => (rolesByProfile.get(row.id!) ?? []).join(', '),
            renderCell: (params) =>
                <Stack direction="row" gap={0.5}>
                    {(rolesByProfile.get(params.row.id!) ?? []).map(role =>
                        <Chip key={role} size="small" label={role} />
                    )}
                </Stack>
        },
        {
            field: "status",
            headerName: "Status",
            renderCell: (params) => <StatusChip status={params.row.status} />
        },
        ...extraColumns
    ];

    return (
        <>
            <Card>
                <CardHeader title={title} />
                <CardContent sx={{ width: '100%' }}>
                    <Stack direction="row" gap={2} alignItems="center" sx={{ mb: 2 }}>
                        <TextField
                            size="small"
                            label="Search"
                            placeholder="Name, email or phone"
                            value={search}
                            onChange={(evt) => setSearch(evt.target.value)}
                            sx={{ flexGrow: 1, maxWidth: 360 }} />
                        <StatusFilterSelect id="profile-status-filter" value={statusFilter} onChange={setStatusFilter} />
                        <FormControl size="small" sx={{ minWidth: 140 }}>
                            <InputLabel id="profile-role-filter-label" shrink>Role</InputLabel>
                            <Select
                                labelId="profile-role-filter-label"
                                label="Role"
                                displayEmpty
                                notched
                                value={roleFilter}
                                onChange={(evt) => setRoleFilter(evt.target.value)}>
                                <MenuItem value="">Any role</MenuItem>
                                {roleOptions.map(role => <MenuItem key={role} value={role}>{role}</MenuItem>)}
                            </Select>
                        </FormControl>
                        <Box sx={{ flexGrow: 1 }} />
                        <Tooltip title="Import from CSV">
                            <IconButton aria-label="Import from CSV" onClick={() => setImportOpen(true)}>
                                <UploadOutlined />
                            </IconButton>
                        </Tooltip>
                        <Tooltip title="Export shown people to CSV">
                            <Box>
                                <IconButton aria-label="Export to CSV" onClick={handleExport} disabled={rows.length === 0}>
                                    <DownloadOutlined />
                                </IconButton>
                            </Box>
                        </Tooltip>
                        <Tooltip title="Add person">
                            <IconButton color="primary"
                                aria-label="Add person"
                                onClick={() => setNewProfile(profileService.empty())} >
                                <PlusCircleOutlined />
                            </IconButton>
                        </Tooltip>
                        <Tooltip title="Delete selected">
                            <Box>
                                <IconButton color="error"
                                    aria-label="Delete selected"
                                    onClick={() => setConfirmOpen(true)}
                                    disabled={selectedIds.length === 0} >
                                    <DeleteOutlined />
                                </IconButton>
                            </Box>
                        </Tooltip>
                    </Stack>
                    <DataGrid
                        rows={rows}
                        columns={columns}
                        loading={loading}
                        getRowId={(row) => row.id || ""}
                        onRowDoubleClick={handleRowDoubleClick}

                        checkboxSelection={true}
                        onRowSelectionModelChange={handleRowSelection}

                        initialState={{
                            pagination: {
                                paginationModel: { pageSize: 10 },
                            },
                            sorting: {
                                sortModel: [{ field: 'name', sort: 'asc' }],
                            },
                        }}

                        pageSizeOptions={[10, 25, 50]}
                        disableRowSelectionOnClick
                        sx={{
                            width: '100%',
                            "& .MuiDataGrid-row": {
                                cursor: "pointer",
                            },
                            "& .MuiDataGrid-cell": {
                                display: "flex",
                                alignItems: "center",
                            },
                        }}
                    />
                </CardContent>
            </Card>
            {newProfile &&
                <ProfileDialog
                    profile={newProfile}
                    title="Add Person"
                    open={true}
                    extraFields={extraFields}
                    onChange={handleNewProfile} />
            }
            <ImportProfilesDialog
                open={importOpen}
                existing={profiles}
                onImport={handleImport}
                onCancel={() => setImportOpen(false)} />
            <ConfirmationDialog
                title="Delete"
                message={`Delete ${selectedIds.length} ${selectedIds.length === 1 ? 'person' : 'people'}? This cannot be undone.`}
                open={confirmOpen}
                handleConfirm={handleDelete}
                handleCancel={() => setConfirmOpen(false)} />
        </>
    );
};
