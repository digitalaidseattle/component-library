/**
 * ProgamsListCard.tsx
 * 
 */

// material-ui
import React, { useCallback, useContext, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
    Avatar,
    Card,
    CardContent,
    IconButton,
    Stack,
    Tooltip,
    Typography
} from '@mui/material';
import {
    DataGrid,
    GridColDef,
    GridFilterModel,
    GridRowSelectionModel,
    GridSortModel
} from "@mui/x-data-grid";

import { DeleteOutlined, PlusOutlined, SettingOutlined } from "@ant-design/icons";
import { RefreshContext, useNotifications } from "@digitalaidseattle/core";
import { ProgramDialog } from "../components";
import { Configuration } from "../Configuration";
import { Profile, Program } from "../types";
import { SearchToolbar } from "./SearchToolbar";
import { ConfirmationDialog } from "@digitalaidseattle/mui";

//
export const ProgamsListCard: React.FC = () => {
    const service = Configuration.getInstance().getProgramService();

    const [programs, setPrograms] = useState<Program[]>([]);
    const [paginationModel, setPaginationModel] = useState({ page: 0, pageSize: 25 });
    const [sortModel, setSortModel] = useState<GridSortModel>([{ field: 'prefix', sort: 'asc' }]);
    const [filterModel, setFilterModel] = useState<GridFilterModel>({ items: [] });
    const [selectionModel, setSelectionModel] = useState<GridRowSelectionModel>({ type: 'include', ids: new Set() });

    const [openProgramModal, setOpenProgramModal] = useState<boolean>(false);
    const [programModalTitle, setProgramModalTitle] = useState<string>("");
    const [program, setProgram] = useState<Program>();
    const [isNewProgram, setIsNewProgram] = useState<boolean>(false);
    const [openDeleteDialog, setOpenDeleteDialog] = useState(false);

    const notifcations = useNotifications();
    const navigate = useNavigate();
    const { refresh } = useContext(RefreshContext);

    const fetchData = useCallback(() => {
        service.findActive()
            .then(pps => setPrograms(pps))
            .catch(err => {
                console.error("Error fetching programs", err);
                notifcations.error(`Error fetching programs: ${err.message}`);
            });
    }, [])

    useEffect(() => {
        let active = true;
        if (active) {
            fetchData();
        }
        return () => {
            active = false;
        }
    }, [service, refresh, fetchData]);

    const columns: GridColDef[] =
        [
            {
                field: "prefix",
                headerName: "Prefix",
                type: "string"
            },
            {
                field: "name",
                headerName: "Name",
                type: "string",
                width: 200
            },
            {
                field: "description",
                headerName: "Description",
                type: "string",
                width: 200
            },
            {
                field: "members",
                headerName: "Members",
                flex: 50,
                sortable: false,
                filterable: false,
                type: "custom",
                valueGetter: (params, row) => {
                    return row.members.map((mem: Profile) => mem.name).join(', ');
                },
                renderCell: (params) => {
                    console.log("renderCell members", params.row.members);
                    return <Stack direction={'row'} gap={1}>
                        {params.row.members.map((mem: Profile) =>
                            <Tooltip title={mem.name}>
                                <Avatar alt={mem.name} src={mem.pic_url!} />
                            </Tooltip>
                        )}
                    </Stack>
                }
            }
        ];

    function handleEditProgram(): void {
        const selectedId = Array.from(selectionModel.ids)[0];
        const program = programs.find(p => p.id === selectedId);
        if (!program) {
            notifcations.error(`Program not found: ${selectedId}`);
            return;
        }
        setProgram(program);
        setIsNewProgram(false);
        setProgramModalTitle(`Edit Program: ${program.name}`);
        setOpenProgramModal(true);
    }

    function handleAddProgram(): void {
        setProgram(service.empty())
        setIsNewProgram(true);
        setProgramModalTitle("Add Program");
        setOpenProgramModal(true);
    }

    function handleChange(submitted: Program | null): void {
        if (submitted) {
            if (isNewProgram) {
                service.insert(submitted)
                    .then(inserted => {
                        navigate(`${inserted.id}`);
                        notifcations.success(`Program created.`);
                    })
            } else {
                service.update(submitted)
                    .then(updated => {
                        fetchData();
                    })
            }
        }
        setOpenProgramModal(false);
    }

    const handleDeleteConfirm = async () => {
        setOpenDeleteDialog(false);
        programs
            .filter(p => selectionModel.ids.has(p.id as string))
            .forEach(p => {
                service.delete(p)
                    .then(() => {
                        notifcations.success(`Deleted program: ${p.name}`);
                        fetchData();
                    })
                    .catch(err => {
                        console.error(`Error deleting program ${p.name}`, err);
                        notifcations.error(`Error deleting program ${p.name}: ${err.message}`);
                    })
            })
    }

    return (
        <>
            <Card>
                <CardContent>
                    <DataGrid
                        rows={programs}
                        columns={columns}

                        paginationMode='client'
                        paginationModel={paginationModel}
                        onPaginationModelChange={setPaginationModel}

                        sortingMode='client'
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

                        pageSizeOptions={[5, 10, 25, 100]}
                        onRowDoubleClick={params => navigate(`${params.row.id}`)}

                        showToolbar={true}
                        slots={{ toolbar: SearchToolbar }}
                        slotProps={{
                            toolbar: {
                                actions: (
                                    <>
                                        <Tooltip title="Add project">
                                            <IconButton color="primary"
                                                aria-label="Add project"
                                                onClick={(e) => {
                                                    handleAddProgram();
                                                    e.stopPropagation();
                                                }}>
                                                <PlusOutlined />
                                            </IconButton>
                                        </Tooltip>
                                        <Tooltip title={`Edit program settings`}>
                                            <IconButton
                                                size="small"
                                                disabled={selectionModel.ids.size !== 1}
                                                onClick={(e) => {
                                                    handleEditProgram();
                                                    e.stopPropagation();
                                                }}
                                            >
                                                <SettingOutlined />
                                            </IconButton>
                                        </Tooltip>
                                        <Tooltip title="Delete selected project(s)">
                                            <span>
                                                <IconButton color="error"
                                                    aria-label="Delete selected projects"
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
                </CardContent>
            </Card>
            <ProgramDialog
                program={program!}
                open={openProgramModal}
                title={programModalTitle}
                onChange={handleChange}
            />
            {openDeleteDialog &&
                <ConfirmationDialog
                    title="Delete"
                    message={`Delete ${selectionModel.ids.size} project(s)? This cannot be undone.`}
                    open={openDeleteDialog}
                    handleConfirm={handleDeleteConfirm}
                    handleCancel={() => setOpenDeleteDialog(false)} />
            }
        </>
    );
}
