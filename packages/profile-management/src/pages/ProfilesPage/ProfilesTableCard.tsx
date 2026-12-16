import React, { useEffect, useState } from "react";
import { Link as RouterLink, useNavigate } from "react-router-dom";

import { DeleteOutlined, PlusOutlined } from "@ant-design/icons";
import { LoadingContext, PageInfo, useNotifications } from "@digitalaidseattle/core";
import { ConfirmationDialog } from "@digitalaidseattle/mui";
import { Card, CardHeader, IconButton, Link, Tooltip } from "@mui/material";
import { DataGrid, GridColDef, GridFilterModel, GridRowSelectionModel, GridSortModel, useGridApiRef } from "@mui/x-data-grid";
import { SearchToolbar } from "../../components/SearchToolbar";
import { Configuration } from "../../Configuration";
import { Profile } from "../../services";

const PAGE_SIZE = 25;

export const ProfilesTableCard: React.FC<{}> = ({ }) => {
    const profileService = Configuration.getInstance().profileService;

    const apiRef = useGridApiRef();
    const navigate = useNavigate();
    const notifications = useNotifications();
    const { setLoading } = React.useContext(LoadingContext);

    const [paginationModel, setPaginationModel] = useState({ page: 0, pageSize: PAGE_SIZE });
    const [sortModel, setSortModel] = useState<GridSortModel>([{ field: 'id', sort: 'asc' }]);
    const [filterModel, setFilterModel] = useState<GridFilterModel>({ items: [] });
    const [pageInfo, setPageInfo] = useState<PageInfo<Profile>>({ rows: [], totalRowCount: 0, });
    const [selectionModel, setSelectionModel] = useState<GridRowSelectionModel>({ type: 'include', ids: new Set() });
    const [openDeleteDialog, setOpenDeleteDialog] = useState(false);


    useEffect(() => {
        let active = true;
        setLoading(true);
        profileService.getAll()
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
        const toDelete = pageInfo.rows.filter(profile => selectionModel.ids.has(profile.id as string));
        setLoading(true);
        try {
            const results = await Promise.allSettled(toDelete.map(profile => profileService.delete(profile.id!)));
            const deletedIds = new Set(toDelete
                .filter((_profile, idx) => results[idx].status === 'fulfilled')
                .map(profile => profile.id));

            // profiles that could not be deleted stay listed and selected
            setPageInfo(prev => {
                const rows = prev.rows.filter(profile => !deletedIds.has(profile.id));
                return { rows, totalRowCount: rows.length };
            });
            setSelectionModel({
                type: 'include',
                ids: new Set(toDelete.filter(profile => !deletedIds.has(profile.id)).map(profile => profile.id as string))
            });

            if (deletedIds.size > 0) {
                notifications.success(`${deletedIds.size} profile(s) deleted.`);
            }
            const failures = results.filter(result => result.status === 'rejected');
            if (failures.length > 0) {
                console.error('Error deleting profiles:', failures);
                notifications.error(`${failures.length} profile(s) could not be deleted.`);
            }
        } finally {
            setLoading(false);
        }
    };

    const columns: GridColDef<Profile>[] =
        [
            {
                field: "last_name",
                headerName: "Last Name",
                minWidth: 240,
                flex: 1,
                type: "string",
                renderCell: (params) => (
                    <Link component={RouterLink} to={`${params.row.id}`}>
                        {params.row.last_name || '(unnamed)'}
                    </Link>
                )
            },
            {
                field: "first_name",
                headerName: "First Name",
                minWidth: 240,
                flex: 1,
                type: "string"
            },
            {
                field: "email",
                headerName: "Email",
                minWidth: 240,
                flex: 1,
                type: "string"
            }

        ];

    return (
        <>
            <Card>
                <CardHeader title="Profiles" />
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
                                    <Tooltip title="Add profile">
                                        <IconButton color="primary"
                                            aria-label="Add profile"
                                            onClick={() => navigate('./new')}>
                                            <PlusOutlined />
                                        </IconButton>
                                    </Tooltip>
                                    <Tooltip title="Delete selected profile(s)">
                                        <span>
                                            <IconButton color="error"
                                                aria-label="Delete selected profiles"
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
                    message={`Delete ${selectionModel.ids.size} profile(s)? This cannot be undone.`}
                    open={openDeleteDialog}
                    handleConfirm={handleDeleteConfirm}
                    handleCancel={() => setOpenDeleteDialog(false)} />
            }
        </>
    );
};
