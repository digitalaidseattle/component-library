/**
 * GroupsListCard.tsx
 *
 * @copyright Digital Aid Seattle 2026
 */
import React, { useEffect, useMemo, useState } from "react";

import { DeleteOutlined, PlusCircleOutlined } from "@ant-design/icons";
import { Box, Card, CardContent, CardHeader, IconButton, Stack, TextField, Tooltip } from "@mui/material";
import { DataGrid, GridColDef, GridRowParams, GridRowSelectionModel } from "@mui/x-data-grid";
import { useNavigate } from "react-router-dom";

import { LoadingContext, useNotifications } from "@digitalaidseattle/core";
import { ConfirmationDialog, InputOption } from "@digitalaidseattle/mui";
import { Group } from "../api";
import { Configuration } from "../services";
import { GroupDialog } from "./GroupDialog";
import { matchesStatus, StatusChip, StatusFilter, StatusFilterSelect } from "./StatusControls";

const message = (error: unknown) => error instanceof Error ? error.message : "Unknown error";

export function matchesGroupSearch(group: Group, search: string): boolean {
    const term = search.trim().toLowerCase();
    if (!term) {
        return true;
    }
    return [group.name, group.type, group.description]
        .some(value => (value ?? '').toLowerCase().includes(term));
}

interface Props {
    title?: string;
    detailPath?: string;
    // venture-specific columns and dialog fields, shown after the base ones
    extraColumns?: GridColDef<Group>[];
    extraFields?: InputOption[];
}

export const GroupsListCard: React.FC<Props> = ({
    title = "Groups",
    detailPath = "groups",
    extraColumns = [],
    extraFields = []
}) => {

    const groupService = Configuration.getInstance().getGroupService();

    const notifications = useNotifications();
    const navigate = useNavigate();
    const { loading, setLoading } = React.useContext(LoadingContext);
    const [groups, setGroups] = useState<Group[]>([]);
    const [selected, setSelected] = useState<Group[]>([]);
    const [search, setSearch] = useState<string>('');
    const [statusFilter, setStatusFilter] = useState<StatusFilter>('active');
    const [newGroup, setNewGroup] = useState<Group>();
    const [confirmOpen, setConfirmOpen] = useState<boolean>(false);

    useEffect(() => {
        fetchData();
    }, []);

    const rows = useMemo(() => groups
        .filter(g => matchesStatus(g, statusFilter))
        .filter(g => matchesGroupSearch(g, search)),
        [groups, search, statusFilter]);

    function fetchData() {
        setLoading(true);
        groupService
            .getAll()
            .then(data => setGroups(data))
            .catch(error => {
                console.error("Error fetching groups:", error);
                notifications.error(`Failed to retrieve groups: ${message(error)}`);
            })
            .finally(() => setLoading(false));
    }

    const handleRowDoubleClick = (params: GridRowParams<Group>) => {
        if (params.row.id) {
            navigate(`/${detailPath}/${params.row.id}`);
        }
    };

    const handleDelete = () => {
        setConfirmOpen(false);
        setLoading(true);
        Promise
            .all(selected.map(group => groupService.delete(group)))
            .then(() => {
                setSelected([]);
                fetchData();
                notifications.success(selected.length === 1 ? "Group deleted." : "Groups deleted.");
            })
            .catch(error => {
                console.error("Error deleting groups:", error);
                notifications.error(`Failed to delete groups: ${message(error)}`);
            })
            .finally(() => setLoading(false));
    }

    const handleNewGroup = (created: Group | null) => {
        setNewGroup(undefined);
        if (created) {
            setLoading(true);
            groupService.create(created)
                .then(saved => {
                    notifications.success(`Added ${saved.name}.`);
                    fetchData();
                })
                .catch(error => {
                    console.error("Error adding group:", error);
                    notifications.error(`Failed to add group: ${message(error)}`);
                })
                .finally(() => setLoading(false));
        }
    }

    function handleRowSelection(model: GridRowSelectionModel) {
        if (model) {
            if (model.type === "include") {
                setSelected(rows.filter(g => model.ids.has(g.id!)));
            } else {
                setSelected(rows.filter(g => !model.ids.has(g.id!)));
            }
        }
    }

    const columns: GridColDef<Group>[] = [
        { field: "name", headerName: "Name", flex: 1, minWidth: 160 },
        { field: "type", headerName: "Type" },
        { field: "description", headerName: "Description", flex: 2, minWidth: 200 },
        {
            field: "members",
            headerName: "Members",
            type: "number",
            valueGetter: (_value, row) => row.members?.length ?? 0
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
                            placeholder="Name, type or description"
                            value={search}
                            onChange={(evt) => setSearch(evt.target.value)}
                            sx={{ flexGrow: 1, maxWidth: 360 }} />
                        <StatusFilterSelect id="group-status-filter" value={statusFilter} onChange={setStatusFilter} />
                        <Box sx={{ flexGrow: 1 }} />
                        <Tooltip title="Add group">
                            <IconButton color="primary"
                                aria-label="Add group"
                                onClick={() => setNewGroup(groupService.empty())} >
                                <PlusCircleOutlined />
                            </IconButton>
                        </Tooltip>
                        <Tooltip title="Delete selected">
                            <Box>
                                <IconButton color="error"
                                    aria-label="Delete selected"
                                    onClick={() => setConfirmOpen(true)}
                                    disabled={selected.length === 0} >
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
            {newGroup &&
                <GroupDialog
                    group={newGroup}
                    title="Add Group"
                    open={true}
                    extraFields={extraFields}
                    onChange={handleNewGroup} />
            }
            <ConfirmationDialog
                title="Delete"
                message={`Delete ${selected.length} ${selected.length === 1 ? 'group' : 'groups'}? Members stay in the system; only their membership is removed. This cannot be undone.`}
                open={confirmOpen}
                handleConfirm={handleDelete}
                handleCancel={() => setConfirmOpen(false)} />
        </>
    );
};
