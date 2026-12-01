/**
 * EditRolesDialog.tsx
 *
 * @copyright Digital Aid Seattle 2026
 */
import React, { useEffect, useState } from "react";

import { Button, Dialog, DialogActions, DialogContent, DialogTitle } from "@mui/material";
import { RolesInput } from "./RolesInput";

interface Props {
    open: boolean;
    title: string;
    roles: string[];
    options: string[];
    onSubmit: (roles: string[]) => void;
    onCancel: () => void;
}

export const EditRolesDialog: React.FC<Props> = ({ open, title, roles, options, onSubmit, onCancel }) => {
    const [value, setValue] = useState<string[]>(roles);

    // reset only when the dialog opens, so edits survive parent re-renders
    useEffect(() => {
        if (open) {
            setValue(roles);
        }
    }, [open]);

    return (
        <Dialog fullWidth={true} open={open} onClose={onCancel}>
            <DialogTitle>{title}</DialogTitle>
            <DialogContent>
                <RolesInput value={value} onChange={setValue} options={options} />
            </DialogContent>
            <DialogActions>
                <Button variant='outlined' sx={{ color: 'text.secondary' }} onClick={onCancel}>Cancel</Button>
                <Button variant='contained' onClick={() => onSubmit(value)}>Save</Button>
            </DialogActions>
        </Dialog>
    );
}
