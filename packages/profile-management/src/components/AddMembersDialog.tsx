/**
 * AddMembersDialog.tsx
 *
 * @copyright Digital Aid Seattle 2026
 */
import React, { useEffect, useState } from "react";

import { Autocomplete, Button, Dialog, DialogActions, DialogContent, DialogTitle, TextField } from "@mui/material";
import { Profile } from "../api";
import { RolesInput } from "./RolesInput";

interface Props {
    open: boolean;
    // people who can be added (already filtered to non-members)
    candidates: Profile[];
    // the venture's role list, for roles given to everyone added
    roleOptions?: string[];
    onSubmit: (selected: Profile[], roles: string[]) => void;
    onCancel: () => void;
}

export const AddMembersDialog: React.FC<Props> = ({ open, candidates, roleOptions = [], onSubmit, onCancel }) => {
    const [selected, setSelected] = useState<Profile[]>([]);
    const [roles, setRoles] = useState<string[]>([]);

    useEffect(() => {
        if (open) {
            setSelected([]);
            setRoles([]);
        }
    }, [open]);

    return (
        <Dialog fullWidth={true} open={open} onClose={onCancel}>
            <DialogTitle>Add Members</DialogTitle>
            <DialogContent>
                <Autocomplete
                    multiple
                    options={candidates}
                    value={selected}
                    onChange={(_evt, value) => setSelected(value)}
                    getOptionLabel={(p) => p.email ? `${p.name} (${p.email})` : p.name}
                    isOptionEqualToValue={(a, b) => a.id === b.id}
                    noOptionsText="No one else to add"
                    renderInput={(params) => <TextField {...params} label="People" sx={{ mt: 1 }} />}
                />
                <RolesInput value={roles} onChange={setRoles} options={roleOptions} label="Roles (optional)" />
            </DialogContent>
            <DialogActions>
                <Button variant='outlined' sx={{ color: 'text.secondary' }} onClick={onCancel}>Cancel</Button>
                <Button variant='contained'
                    disabled={selected.length === 0}
                    onClick={() => onSubmit(selected, roles)}>Add</Button>
            </DialogActions>
        </Dialog>
    );
}
