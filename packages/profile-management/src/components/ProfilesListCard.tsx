/**
 * ProfilesListCard.tsx
 *
 * @copyright Digital Aid Seattle 2026
 */
import React, { useEffect, useMemo, useState } from "react";

import { DeleteOutlined, PlusCircleOutlined } from "@ant-design/icons";
import {
    Box, Card, CardContent, CardHeader, Chip, FormControl, IconButton,
    InputLabel, MenuItem, Select, Stack, TextField, Tooltip
} from "@mui/material";
import { DataGrid, GridColDef, GridRowParams, GridRowSelectionModel } from "@mui/x-data-grid";
import { useNavigate } from "react-router-dom";

import { LoadingContext, useNotifications } from "@digitalaidseattle/core";
import { ConfirmationDialog, InputOption } from "@digitalaidseattle/mui";
import { Profile, Status } from "../api";
import { Configuration } from "../services";
import { ProfileDialog } from "./ProfileDialog";

type StatusFilter = Status | 'all';

const message = (error: unknown) => error instanceof Error ? error.message : "Unknown error";

export function matchesSearch(profile: Profile, search: string): boolean {
    const term = search.trim().toLowerCase();
    if (!term) {
        return true;
    }
    return [profile.name, profile.first_name, profile.last_name, profile.email, profile.phone]
        .some(value => (value ?? '').toLowerCase().includes(term));
}

export const StatusChip: React.FC<{ status: Status }> = ({ status }) =>
    <Chip size="small"
        label={status === 'active' ? 'Active' : 'Inactive'}
        color={status === 'active' ? 'success' : 'default'} />;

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

    const notifications = useNotifications();
    const navigate = useNavigate();
    const { loading, setLoading } = React.useContext(LoadingContext);
    const [profiles, setProfiles] = useState<Profile[]>([]);
    const [selectedIds, setSelectedIds] = useState<string[]>([]);
    const [search, setSearch] = useState<string>('');
    const [statusFilter, setStatusFilter] = useState<StatusFilter>('active');
    const [newProfile, setNewProfile] = useState<Profile>();
    const [confirmOpen, setConfirmOpen] = useState<boolean>(false);

    useEffect(() => {
        fetchData();
    }, []);

    const rows = useMemo(() => profiles
        .filter(p => statusFilter === 'all' || p.status === statusFilter)
        .filter(p => matchesSearch(p, search)),
        [profiles, search, statusFilter]);

    function fetchData() {
        setLoading(true);
        profileService
            .getAll()
            .then(data => setProfiles(data))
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
                        <FormControl size="small" sx={{ minWidth: 140 }}>
                            <InputLabel id="profile-status-filter-label">Status</InputLabel>
                            <Select
                                labelId="profile-status-filter-label"
                                label="Status"
                                value={statusFilter}
                                onChange={(evt) => setStatusFilter(evt.target.value as StatusFilter)}>
                                <MenuItem value="active">Active</MenuItem>
                                <MenuItem value="inactive">Inactive</MenuItem>
                                <MenuItem value="all">All</MenuItem>
                            </Select>
                        </FormControl>
                        <Box sx={{ flexGrow: 1 }} />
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
            <ConfirmationDialog
                title="Delete"
                message={`Delete ${selectedIds.length} ${selectedIds.length === 1 ? 'person' : 'people'}? This cannot be undone.`}
                open={confirmOpen}
                handleConfirm={handleDelete}
                handleCancel={() => setConfirmOpen(false)} />
        </>
    );
};
