import React, { useEffect, useState } from "react";
import { Link as RouterLink, NavLink, useNavigate } from "react-router-dom";

import { DeleteOutlined, HomeOutlined, PlusOutlined } from "@ant-design/icons";
import { LoadingContext, PageInfo, useNotifications } from "@digitalaidseattle/core";
import { ConfirmationDialog } from "@digitalaidseattle/mui";
import { Breadcrumbs, Card, CardHeader, IconButton, Link, Tooltip, Typography } from "@mui/material";
import { DataGrid, GridColDef, GridFilterModel, GridRowSelectionModel, GridSortModel, useGridApiRef } from "@mui/x-data-grid";
import { SearchToolbar } from "../components/SearchToolbar";
import { Configuration } from "../Configuration";
import { Group } from "../services";

const PAGE_SIZE = 25;

export const GroupsPage: React.FC<{}> = ({ }) => {
    const groupService = Configuration.getInstance().groupService;

    const apiRef = useGridApiRef();
    const navigate = useNavigate();
    const notifications = useNotifications();
    const { setLoading } = React.useContext(LoadingContext);

    const [paginationModel, setPaginationModel] = useState({ page: 0, pageSize: PAGE_SIZE });
    const [sortModel, setSortModel] = useState<GridSortModel>([{ field: 'id', sort: 'asc' }]);
    const [filterModel, setFilterModel] = useState<GridFilterModel>({ items: [] });
    const [pageInfo, setPageInfo] = useState<PageInfo<Group>>({ rows: [], totalRowCount: 0, });
    const [selectionModel, setSelectionModel] = useState<GridRowSelectionModel>({ type: 'include', ids: new Set() });
    const [openDeleteDialog, setOpenDeleteDialog] = useState(false);


    useEffect(() => {
        let active = true;
        setLoading(true);
        groupService.getAll()
            .then(data => {
                if (active) {
                    console.log(data)
                    setPageInfo({ rows: data, totalRowCount: data.length });
                }
            })
            .catch(err => {
                console.error('Error fetching profiles:', err);
            })
            .finally(() => setLoading(false));
        return () => { active = false; };

    }, []);

    const handleDeleteConfirm = async () => {
        setOpenDeleteDialog(false);
        const toDelete = pageInfo.rows.filter(group => selectionModel.ids.has(group.id as string));
        setLoading(true);
        try {
            const results = await Promise.allSettled(toDelete.map(group => groupService.delete(group)));
            const deletedIds = new Set(toDelete
                .filter((_group, idx) => results[idx].status === 'fulfilled')
                .map(group => group.id));

            // groups that could not be deleted stay listed and selected
            setPageInfo(prev => {
                const rows = prev.rows.filter(group => !deletedIds.has(group.id));
                return { rows, totalRowCount: rows.length };
            });
            setSelectionModel({
                type: 'include',
                ids: new Set(toDelete.filter(group => !deletedIds.has(group.id)).map(group => group.id as string))
            });

            if (deletedIds.size > 0) {
                notifications.success(`${deletedIds.size} group(s) deleted.`);
            }
            const failures = results.filter(result => result.status === 'rejected');
            if (failures.length > 0) {
                console.error('Error deleting groups:', failures);
                notifications.error(`${failures.length} group(s) could not be deleted.`);
            }
        } finally {
            setLoading(false);
        }
    };

    const columns: GridColDef<Group>[] =
        [
            {
                field: "name",
                headerName: "Name",
                minWidth: 240,
                flex: 1,
                type: "string",
                renderCell: (params) => (
                    <Link component={RouterLink} to={`${params.row.id}`}>
                        {params.row.name || '(unnamed)'}
                    </Link>
                )
            }
        ];

    return (
        <>
            <Breadcrumbs aria-label="breadcrumb">
                <NavLink color="text.primary" to="/" ><IconButton size="medium"><HomeOutlined /></IconButton></NavLink>
                <Typography color="text.primary">Groups</Typography>
            </Breadcrumbs>
            <Card>
                <CardHeader title="Groups" />
                <DataGrid
                    apiRef={apiRef}
                    rows={pageInfo.rows}
                    columns={columns}
                    pageSizeOptions={[10, 25, 50, 100]}

                    paginationMode='client'
                    paginationModel={paginationModel}
                    onPaginationModelChange={setPaginationModel}

                    sortingMode="client"
                    sortModel={sortModel}
                    onSortModelChange={setSortModel}

                    filterMode="client"
                    filterModel={filterModel}
                    onFilterModelChange={setFilterModel}

                    checkboxSelection
                    disableRowSelectionOnClick
                    disableRowSelectionExcludeModel // "select all" lists ids explicitly
                    rowSelectionModel={selectionModel}
                    onRowSelectionModelChange={setSelectionModel}

                    showToolbar={true}
                    slots={{ toolbar: SearchToolbar }}
                    slotProps={{
                        toolbar: {
                            actions: (
                                <>
                                    <Tooltip title="Add group">
                                        <IconButton color="primary"
                                            aria-label="Add group"
                                            onClick={() => navigate('./new')}>
                                            <PlusOutlined />
                                        </IconButton>
                                    </Tooltip>
                                    <Tooltip title="Delete selected group(s)">
                                        <span>
                                            <IconButton color="error"
                                                aria-label="Delete selected groups"
                                                disabled={selectionModel.ids.size === 0}
                                                onClick={() => setOpenDeleteDialog(true)}>
                                                <DeleteOutlined />
                                            </IconButton>
                                        </span>
                                    </Tooltip>
                                </>
                            )
                        }
                    }}
                />
            </Card>
            {openDeleteDialog &&
                <ConfirmationDialog
                    title="Delete"
                    message={`Delete ${selectionModel.ids.size} group(s)? This cannot be undone.`}
                    open={openDeleteDialog}
                    handleConfirm={handleDeleteConfirm}
                    handleCancel={() => setOpenDeleteDialog(false)} />
            }
        </>
    );
};
