import { Entity } from '@digitalaidseattle/core';
import { Autocomplete, FormControl, FormLabel, TextField } from '@mui/material';
import Box from '@mui/material/Box';
import Chip from '@mui/material/Chip';
import React, { useMemo, useState } from 'react';

/**
 * EntityListInput
 *
 * Styled like DelimitedListInput: selected entities are shown as deletable
 * chips above a text field. Typing in the field searches the `source` list
 * (matching against `entityLabel`); picking a match adds it to the value.
 *
 * Props:
 * - source: T[]                    entities available for selection
 * - value: T[]                     currently selected entities (controlled)
 * - onChange: (T[]) => void        called with the updated selection
 * - entityLabel: (T) => string     text used for chips and searching
 *                                  (defaults to name, then title, then id)
 * - entityRender: (T) => ReactNode optional custom rendering of a search result
 * - label, placeholder, error, disabled, fullWidth, size
 */
type EntityListInputProps<T extends Entity> = {
    source: T[];
    value: T[];
    onChange: (next: T[]) => void;
    label?: React.ReactNode;
    placeholder?: string;
    error?: boolean;
    disabled?: boolean;
    fullWidth?: boolean;
    size?: 'small' | 'medium';
    entityLabel?: (entity: T) => string;
    entityRender?: (entity: T) => React.ReactNode;
};

const defaultEntityLabel = (entity: Entity): string => {
    const e = entity as any;
    return String(e.name ?? e.title ?? e.id ?? '');
};

export default function EntityListInput<T extends Entity>({
    source = [],
    value = [],
    onChange,
    label = 'Values',
    placeholder = 'Type to search',
    error = false,
    disabled = false,
    fullWidth = true,
    size = 'medium',
    entityLabel = defaultEntityLabel,
    entityRender,
}: EntityListInputProps<T>) {
    const [inputText, setInputText] = useState<string>('');

    // Only offer entities that are not already selected
    const options = useMemo(
        () => source.filter(src => !value.some(v => v.id === src.id)),
        [source, value]
    );

    const handleSelect = (_evt: React.SyntheticEvent, selection: T | null) => {
        if (selection) {
            onChange([...value, selection]);
        }
        setInputText('');
    };

    const handleDeleteChip = (entity: T) => {
        onChange(value.filter(v => v.id !== entity.id));
    };

    return (
        <FormControl fullWidth={fullWidth}>
            <FormLabel>{label}</FormLabel>
            <Box
                sx={{
                    width: fullWidth ? "100%" : "auto",
                    display: "flex",
                    flexDirection: "column",
                    gap: 1.5,
                    mt: 1,
                    p: 1.5,
                    border: 1,
                    borderColor: error ? "error.main" : "divider",
                    borderRadius: 1,
                    bgcolor: "background.paper",
                    "&:focus-within": {
                        borderColor: "primary.main",
                        borderWidth: 2,
                    },
                }}
            >
                {value.length > 0 && (
                    <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.5 }}>
                        {value.map((entity, index) => (
                            <Chip
                                key={`${entity.id}-${index}`}
                                label={entityLabel(entity)}
                                size="small"
                                onDelete={disabled ? undefined : () => handleDeleteChip(entity)}
                            />
                        ))}
                    </Box>
                )}
                <Autocomplete<T>
                    options={options}
                    value={null}
                    inputValue={inputText}
                    onInputChange={(_evt, text, reason) => {
                        // Autocomplete resets input on selection; we clear it ourselves
                        if (reason !== 'reset') setInputText(text);
                    }}
                    onChange={handleSelect}
                    getOptionLabel={entityLabel}
                    isOptionEqualToValue={(a, b) => a.id === b.id}
                    getOptionKey={(option) => String(option.id)}
                    renderOption={entityRender
                        ? ({ key, ...props }, option) => <li key={key} {...props}>{entityRender(option)}</li>
                        : undefined}
                    disabled={disabled}
                    size={size}
                    fullWidth
                    noOptionsText="No matches"
                    renderInput={(params) => (
                        <TextField
                            {...params}
                            placeholder={placeholder}
                            error={error}
                            variant="outlined"
                        />
                    )}
                />
            </Box>
        </FormControl>
    );
}

/* Example usage:

function Example({ profiles }: { profiles: Profile[] }) {
  const [members, setMembers] = useState<Profile[]>([]);

  return (
    <EntityListInput
      label="Members"
      source={profiles}
      value={members}
      onChange={setMembers}
      entityLabel={p => p.name}
    />
  );
}

*/
