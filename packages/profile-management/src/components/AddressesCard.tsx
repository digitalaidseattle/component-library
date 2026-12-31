/**
 * AddressesCard.tsx
 * Table of addresses, stored in the form's `addresses` field; an address is added or edited in a dialog.
 * Works with any form whose values have an `id` and `addresses` (e.g. Profile, Group).
 * Changes are kept in the form, so they are persisted when the page saves.
 */
import React, { useEffect, useState } from "react";

import { DeleteOutlined, EditOutlined, PlusCircleOutlined } from "@ant-design/icons";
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
    Tooltip
} from "@mui/material";
import { DataGrid, GridColDef, GridRowSelectionModel } from "@mui/x-data-grid";
import { useFieldArray, UseFormReturn } from "react-hook-form";
import { v4 as uuid } from 'uuid';

import { Identifier } from "@digitalaidseattle/core";
import { Address } from "../services";

const ADDRESS_TYPES = ['home', 'work', 'office', 'mailing', 'billing'];

export type AddressOwner = {
    id?: Identifier | null;
    addresses?: Address[];
}

export type AddressesCardProps<T extends AddressOwner> = {
    form: UseFormReturn<T, any, any>;
    // which id field of a new address is set to the owner's id
    ownerType: 'profile' | 'group';
}

type AddressField = Exclude<keyof Address, 'id' | 'profile_id' | 'group_id'>;

const AddressDialog: React.FC<{
    address: Address | null,
    isNew: boolean,
    onClose: () => void,
    onSave: (address: Address) => void
}> = ({ address, isNew, onClose, onSave }) => {
    const [value, setValue] = useState<Address | null>(address);

    useEffect(() => {
        setValue(address);
    }, [address]);

    if (!value) {
        return null;
    }

    const field = (name: AddressField, label: string) => ({
        fullWidth: true,
        label,
        value: value[name] ?? '',
        onChange: (e: React.ChangeEvent<HTMLInputElement>) => setValue({ ...value, [name]: e.target.value })
    });

    return (
        <Dialog open={!!address} onClose={onClose} fullWidth maxWidth="sm">
            <DialogTitle>{isNew ? 'Add Address' : 'Edit Address'}</DialogTitle>
            <DialogContent>
                <Grid container spacing={2} sx={{ mt: 1 }}>
                    <Grid size={{ xs: 12, sm: 6 }}>
                        <Autocomplete
                            freeSolo
                            options={ADDRESS_TYPES}
                            inputValue={value.type ?? ''}
                            onInputChange={(_e, type) => setValue({ ...value, type })}
                            renderInput={(params) => <TextField {...params} label="Type" />}
                        />
                    </Grid>
                    <Grid size={12}>
                        <TextField {...field('street_1', 'Street')} />
                    </Grid>
                    <Grid size={12}>
                        <TextField {...field('street_2', 'Street (line 2)')} />
                    </Grid>
                    <Grid size={{ xs: 12, sm: 6 }}>
                        <TextField {...field('city', 'City')} />
                    </Grid>
                    <Grid size={{ xs: 6, sm: 3 }}>
                        <TextField {...field('state', 'State')} />
                    </Grid>
                    <Grid size={{ xs: 6, sm: 3 }}>
                        <TextField {...field('postal_code', 'Postal Code')} />
                    </Grid>
                    <Grid size={{ xs: 12, sm: 6 }}>
                        <TextField {...field('country', 'Country')} />
                    </Grid>
                </Grid>
            </DialogContent>
            <DialogActions>
                <Button onClick={onClose} sx={{ color: 'text.secondary' }}>Cancel</Button>
                <Button variant="contained" onClick={() => onSave(value)}>
                    {isNew ? 'Add' : 'OK'}
                </Button>
            </DialogActions>
        </Dialog>
    );
};

export function AddressesCard<T extends AddressOwner>({ form, ownerType }: AddressesCardProps<T>) {
    // the card only touches `id` and `addresses`, which every AddressOwner has
    const { control, getValues } = form as unknown as UseFormReturn<AddressOwner>;
    const { fields, append, update, remove } = useFieldArray({
        control,
        name: 'addresses',
        keyName: 'key'   // keep the address's own `id` intact
    });

    const [selectedIds, setSelectedIds] = useState<Identifier[]>([]);
    const [editing, setEditing] = useState<{ address: Address, index: number } | null>(null);

    const rows: Address[] = fields.map(({ key, ...address }) => address as Address);

    const handleAdd = () => {
        const ownerId = getValues('id') ?? '';
        setEditing({
            index: -1,
            address: {
                id: uuid(),
                type: ownerType === 'group' ? 'office' : 'home',
                profile_id: ownerType === 'profile' ? ownerId : '',
                group_id: ownerType === 'group' ? ownerId : '',
                street_1: '',
                street_2: '',
                city: '',
                state: '',
                country: '',
                postal_code: ''
            }
        });
    };

    const handleEdit = (address: Address) => {
        setEditing({ address, index: rows.findIndex(r => r.id === address.id) });
    };

    const handleSave = (address: Address) => {
        if (editing && editing.index >= 0) {
            update(editing.index, address);
        } else {
            append(address);
        }
        setEditing(null);
    };

    const handleRemove = () => {
        const indexes = rows
            .map((r, i) => selectedIds.includes(r.id!) ? i : -1)
            .filter(i => i >= 0);
        if (indexes.length === 0) {
            return;
        }
        if (!window.confirm(`Remove ${indexes.length} address(es)?`)) {
            return;
        }
        remove(indexes);
        setSelectedIds([]);
    };

    const handleRowSelection = (model: GridRowSelectionModel) => {
        if (model.type === 'include') {
            setSelectedIds([...model.ids] as Identifier[]);
        } else {
            setSelectedIds(rows.map(r => r.id!).filter(id => !model.ids.has(id as string)));
        }
    };

    const columns: GridColDef<Address>[] = [
        {
            field: 'edit',
            headerName: '',
            width: 60,
            sortable: false,
            filterable: false,
            disableColumnMenu: true,
            renderCell: ({ row }) => (
                <Tooltip title="Edit Address">
                    <IconButton size="small" onClick={() => handleEdit(row)}>
                        <EditOutlined />
                    </IconButton>
                </Tooltip>
            )
        },
        { field: 'type', headerName: 'Type', width: 110 },
        {
            field: 'street_1',
            headerName: 'Street',
            flex: 1,
            minWidth: 200,
            valueGetter: (_value, row) => [row.street_1, row.street_2].filter(Boolean).join(', ')
        },
        { field: 'city', headerName: 'City', width: 140 },
        { field: 'state', headerName: 'State', width: 90 },
        { field: 'postal_code', headerName: 'Postal Code', width: 120 },
        { field: 'country', headerName: 'Country', width: 120 }
    ];

    const AddressesToolbar = () => (
        <Toolbar sx={{ gap: 2, backgroundColor: 'background.default' }}>
            <Tooltip title="Add Address">
                <IconButton color="primary" onClick={handleAdd}>
                    <PlusCircleOutlined />
                </IconButton>
            </Tooltip>
            <Tooltip title="Remove Address(es)">
                <Box>
                    <IconButton color="error"
                        disabled={selectedIds.length === 0}
                        onClick={handleRemove}>
                        <DeleteOutlined />
                    </IconButton>
                </Box>
            </Tooltip>
        </Toolbar>
    );

    return (
        <>
            <Card sx={{ flexShrink: 0 }}>
                <CardHeader title="Addresses" />
                <CardContent sx={{ width: '100%' }}>
                    <DataGrid
                        rows={rows}
                        columns={columns}
                        getRowId={(row) => row.id as string}
                        showToolbar
                        slots={{ toolbar: AddressesToolbar }}
                        checkboxSelection
                        rowSelectionModel={{ type: 'include', ids: new Set(selectedIds as string[]) }}
                        onRowSelectionModelChange={handleRowSelection}
                        onRowDoubleClick={({ row }) => handleEdit(row)}
                        disableRowSelectionOnClick
                        initialState={{
                            pagination: { paginationModel: { pageSize: 5 } },
                        }}
                        pageSizeOptions={[5, 10, 25]}
                        sx={{ width: '100%' }}
                    />
                </CardContent>
            </Card>

            <AddressDialog
                address={editing?.address ?? null}
                isNew={editing?.index === -1}
                onClose={() => setEditing(null)}
                onSave={handleSave}
            />
        </>
    );
}
