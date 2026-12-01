/**
 * RolesInput.tsx
 *
 * @copyright Digital Aid Seattle 2026
 */
import React from "react";

import { Autocomplete, Chip, TextField } from "@mui/material";

interface Props {
    value: string[];
    onChange: (roles: string[]) => void;
    // the venture's role list; when empty, any role name can be typed
    options: string[];
    label?: string;
}

export const RolesInput: React.FC<Props> = ({ value, onChange, options, label = "Roles" }) => {
    const freeSolo = options.length === 0;
    return (
        <Autocomplete
            multiple
            freeSolo={freeSolo}
            options={options}
            value={value}
            onChange={(_evt, roles) => onChange(roles as string[])}
            renderValue={(roles, getItemProps) => roles.map((role, index) => {
                const { key, ...itemProps } = getItemProps({ index });
                return <Chip key={key} size="small" label={role} {...itemProps} />;
            })}
            renderInput={(params) =>
                <TextField {...params}
                    label={label}
                    helperText={freeSolo ? "Type a role and press Enter" : undefined}
                    sx={{ mt: 1 }} />
            }
        />
    );
}
