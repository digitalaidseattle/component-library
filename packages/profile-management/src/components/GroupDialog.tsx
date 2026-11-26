/**
 * GroupDialog.tsx
 *
 * @copyright Digital Aid Seattle 2026
 */
import React from "react";

import { InputFormDialog, InputOption } from "@digitalaidseattle/mui";
import { Group } from "../api";

export const GROUP_INPUT_FIELDS: InputOption[] = [
    { name: "name", label: 'Name', disabled: false },
    { name: "type", label: 'Type', disabled: false },
    { name: "description", label: 'Description', disabled: false, size: 3 },
    {
        name: "status",
        label: 'Status',
        type: 'select',
        disabled: false,
        options: [
            { label: 'Active', value: 'active' },
            { label: 'Inactive', value: 'inactive' }
        ]
    }
];

interface Props<T extends Group> {
    group: T;
    title: string;
    open: boolean;
    onChange: (updated: T | null) => void;
    // venture-specific fields, shown after the base fields
    extraFields?: InputOption[];
}

export const GroupDialog = <T extends Group,>({
    group,
    title,
    open,
    onChange,
    extraFields = []
}: Props<T>) => {
    return (
        <InputFormDialog
            entity={group}
            open={open}
            title={title}
            inputFields={[...GROUP_INPUT_FIELDS, ...extraFields]}
            onChange={onChange} />
    );
}
