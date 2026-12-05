import React, { useEffect, useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";

import { ExpandAltOutlined, HomeOutlined, PlusOutlined } from "@ant-design/icons";
import { LoadingContext, PageInfo } from "@digitalaidseattle/core";
import { Breadcrumbs, Card, CardHeader, IconButton, Tooltip, Typography } from "@mui/material";
import { DataGrid, GridColDef, GridFilterModel, GridSortModel, useGridApiRef } from "@mui/x-data-grid";
import { Group } from "../services";
import { SearchToolbar } from "../components/SearchToolbar";
import { Configuration } from "../Configuration";

const PAGE_SIZE = 25;

export const GroupsPage: React.FC<{}> = ({ }) => {
    const groupService = Configuration.getInstance().groupService;

    const apiRef = useGridApiRef();
    const navigate = useNavigate();
    const { setLoading } = React.useContext(LoadingContext);

    const [paginationModel, setPaginationModel] = useState({ page: 0, pageSize: PAGE_SIZE });
    const [sortModel, setSortModel] = useState<GridSortModel>([{ field: 'id', sort: 'asc' }]);
    const [filterModel, setFilterModel] = useState<GridFilterModel>({ items: [] });
    const [pageInfo, setPageInfo] = useState<PageInfo<Group>>({ rows: [], totalRowCount: 0, });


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

    const columns: GridColDef[] =
        [
            {
                field: "actions",
                headerName: "",
                width: 90,
                align: "center",
                headerAlign: "center",
                sortable: false,
                filterable: false,
                disableColumnMenu: true,
                renderCell: (params) => (
                    <Tooltip title="View group">
                        <IconButton
                            color="primary"
                            size="small"
                            aria-label="View Group"
                            onClick={(event) => {
                                event.stopPropagation();
                                navigate(`${params.row.id}`);
                            }}
                        >
                            <ExpandAltOutlined />
                        </IconButton>
                    </Tooltip>
                )
            },
            {
                field: "name",
                headerName: "Name",
                minWidth: 240,
                flex: 1,
                type: "string"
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

                    onRowDoubleClick={params => navigate(`/legislator/${params.row.Id}`)}
                    showToolbar={true}
                    slots={{ toolbar: SearchToolbar }}
                    slotProps={{
                        toolbar: {
                            actions: (
                                <Tooltip title="View committee">
                                    <IconButton color="primary"
                                        aria-label="Add group"
                                        onClick={() => navigate('./new')}>
                                        <PlusOutlined />
                                    </IconButton>
                                </Tooltip>
                            )
                        }
                    }}
                />
            </Card>
        </>
    );
};
