/**
 * StatusControls.tsx
 *
 * @copyright Digital Aid Seattle 2026
 */
import React from "react";

import { Chip, FormControl, InputLabel, MenuItem, Select } from "@mui/material";
import { Status } from "../api";

export type StatusFilter = Status | 'all';

export const StatusChip: React.FC<{ status: Status }> = ({ status }) =>
    <Chip size="small"
        label={status === 'active' ? 'Active' : 'Inactive'}
        color={status === 'active' ? 'success' : 'default'} />;

export const StatusFilterSelect: React.FC<{
    id: string,
    value: StatusFilter,
    onChange: (value: StatusFilter) => void
}> = ({ id, value, onChange }) =>
    <FormControl size="small" sx={{ minWidth: 140 }}>
        <InputLabel id={`${id}-label`}>Status</InputLabel>
        <Select
            labelId={`${id}-label`}
            label="Status"
            value={value}
            onChange={(evt) => onChange(evt.target.value as StatusFilter)}>
            <MenuItem value="active">Active</MenuItem>
            <MenuItem value="inactive">Inactive</MenuItem>
            <MenuItem value="all">All</MenuItem>
        </Select>
    </FormControl>;

export function matchesStatus(entity: { status: Status }, filter: StatusFilter): boolean {
    return filter === 'all' || entity.status === filter;
}
