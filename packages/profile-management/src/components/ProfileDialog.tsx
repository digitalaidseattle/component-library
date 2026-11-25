/**
 * ProfileDialog.tsx
 *
 * @copyright Digital Aid Seattle 2026
 */
import React from "react";

import { InputFormDialog, InputOption } from "@digitalaidseattle/mui";
import { Profile } from "../api";

export const PROFILE_INPUT_FIELDS: InputOption[] = [
    { name: "name", label: 'Display Name', disabled: false },
    { name: "first_name", label: 'First Name', disabled: false },
    { name: "last_name", label: 'Last Name', disabled: false },
    { name: "email", label: 'Email', disabled: false },
    { name: "phone", label: 'Phone', disabled: false },
    { name: "location", label: 'Location', disabled: false },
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

interface Props<T extends Profile> {
    profile: T;
    title: string;
    open: boolean;
    onChange: (updated: T | null) => void;
    // venture-specific fields, shown after the base fields
    extraFields?: InputOption[];
}

export const ProfileDialog = <T extends Profile,>({
    profile,
    title,
    open,
    onChange,
    extraFields = []
}: Props<T>) => {
    return (
        <InputFormDialog
            entity={profile}
            open={open}
            title={title}
            inputFields={[...PROFILE_INPUT_FIELDS, ...extraFields]}
            onChange={onChange} />
    );
}
