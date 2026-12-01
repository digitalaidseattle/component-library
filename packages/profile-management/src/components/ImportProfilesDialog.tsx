/**
 * ImportProfilesDialog.tsx
 *
 * @copyright Digital Aid Seattle 2026
 */
import React, { useEffect, useMemo, useState } from "react";

import { UploadOutlined } from "@ant-design/icons";
import {
    Alert, Box, Button, Chip, Dialog, DialogActions, DialogContent, DialogTitle,
    FormControl, FormControlLabel, FormLabel, MenuItem, Radio, RadioGroup, Select,
    Stack, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Typography
} from "@mui/material";

import { Profile } from "../api";
import {
    buildImportRows, ColumnMapping, ExistingAction, guessMapping, IMPORT_FIELDS,
    ImportField, ImportRow, parseCsv
} from "../services";

const RESULT_LABELS: Record<ImportRow['action'], { label: string, color: 'success' | 'info' | 'default' | 'error' }> = {
    create: { label: 'New', color: 'success' },
    update: { label: 'Update', color: 'info' },
    skip: { label: 'Already exists', color: 'default' },
    error: { label: 'Error', color: 'error' }
};

function readFile(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = () => reject(reader.error);
        reader.readAsText(file);
    });
}

interface Props {
    open: boolean;
    // everyone already in the system, to match by email
    existing: Profile[];
    onImport: (rows: ImportRow[]) => void;
    onCancel: () => void;
}

export const ImportProfilesDialog: React.FC<Props> = ({ open, existing, onImport, onCancel }) => {
    const [fileName, setFileName] = useState<string>();
    const [fileError, setFileError] = useState<string>();
    const [headers, setHeaders] = useState<string[]>([]);
    const [data, setData] = useState<string[][]>([]);
    const [mapping, setMapping] = useState<ColumnMapping>([]);
    const [onExisting, setOnExisting] = useState<ExistingAction>('skip');

    useEffect(() => {
        if (open) {
            setFileName(undefined);
            setFileError(undefined);
            setHeaders([]);
            setData([]);
            setMapping([]);
            setOnExisting('skip');
        }
    }, [open]);

    const rows = useMemo(() => buildImportRows(data, mapping, existing, onExisting),
        [data, mapping, existing, onExisting]);

    const count = (action: ImportRow['action']) => rows.filter(r => r.action === action).length;
    const toSave = count('create') + count('update');
    const emailMapped = mapping.includes('email');

    async function handleFile(evt: React.ChangeEvent<HTMLInputElement>) {
        const file = evt.target.files?.[0];
        evt.target.value = '';
        if (!file) {
            return;
        }
        setFileName(file.name);
        try {
            const parsed = parseCsv(await readFile(file));
            if (parsed.length < 2) {
                setFileError('The file needs a header row and at least one person.');
                setHeaders([]);
                setData([]);
                return;
            }
            setFileError(undefined);
            setHeaders(parsed[0]);
            setData(parsed.slice(1));
            setMapping(guessMapping(parsed[0]));
        } catch (error) {
            console.error("Error reading file:", error);
            setFileError('The file could not be read.');
        }
    }

    function changeMapping(column: number, field: ImportField | null) {
        // a field can only come from one column
        setMapping(mapping.map((f, i) => i === column ? field : (field && f === field ? null : f)));
    }

    return (
        <Dialog fullWidth={true} maxWidth="md" open={open} onClose={onCancel}>
            <DialogTitle>Import People</DialogTitle>
            <DialogContent>
                <Stack gap={2}>
                    <Typography color="text.secondary">
                        Upload a CSV file with a header row. People are matched to existing records by email.
                    </Typography>
                    <Stack direction="row" gap={2} alignItems="center">
                        <Button component="label" variant="outlined" startIcon={<UploadOutlined />}>
                            Choose CSV file
                            <input hidden type="file" accept=".csv,text/csv" data-testid="import-file" onChange={handleFile} />
                        </Button>
                        {fileName && <Typography>{fileName}</Typography>}
                    </Stack>
                    {fileError && <Alert severity="error">{fileError}</Alert>}

                    {headers.length > 0 && <>
                        <FormLabel>Columns</FormLabel>
                        <Stack gap={1}>
                            {headers.map((header, column) =>
                                <Stack key={column} direction="row" gap={2} alignItems="center">
                                    <Typography sx={{ minWidth: 180 }}>{header || `Column ${column + 1}`}</Typography>
                                    <FormControl size="small" sx={{ minWidth: 200 }}>
                                        <Select
                                            inputProps={{ 'aria-label': `Field for ${header || `column ${column + 1}`}` }}
                                            value={mapping[column] ?? ''}
                                            displayEmpty
                                            onChange={(evt) => changeMapping(column, (evt.target.value || null) as ImportField | null)}>
                                            <MenuItem value=""><em>Don't import</em></MenuItem>
                                            {IMPORT_FIELDS.map(f => <MenuItem key={f.field} value={f.field}>{f.label}</MenuItem>)}
                                        </Select>
                                    </FormControl>
                                </Stack>
                            )}
                        </Stack>
                        {!emailMapped && <Alert severity="warning">Choose which column holds the email address.</Alert>}

                        <FormControl>
                            <FormLabel>If someone already exists</FormLabel>
                            <RadioGroup row value={onExisting} onChange={(evt) => setOnExisting(evt.target.value as ExistingAction)}>
                                <FormControlLabel value="skip" control={<Radio />} label="Skip them" />
                                <FormControlLabel value="update" control={<Radio />} label="Update them (blank cells keep current values)" />
                            </RadioGroup>
                        </FormControl>

                        <Stack direction="row" gap={1} flexWrap="wrap">
                            <Chip color="success" label={`${count('create')} new`} />
                            <Chip color="info" label={`${count('update')} to update`} />
                            <Chip label={`${count('skip')} already exist`} />
                            <Chip color="error" label={`${count('error')} with errors`} />
                        </Stack>

                        <TableContainer sx={{ maxHeight: 320 }}>
                            <Table size="small" stickyHeader>
                                <TableHead>
                                    <TableRow>
                                        <TableCell>Line</TableCell>
                                        <TableCell>Name</TableCell>
                                        <TableCell>Email</TableCell>
                                        <TableCell>Result</TableCell>
                                    </TableRow>
                                </TableHead>
                                <TableBody>
                                    {rows.map(row =>
                                        <TableRow key={row.line}>
                                            <TableCell>{row.line}</TableCell>
                                            <TableCell>{row.values.name || [row.values.first_name, row.values.last_name].filter(Boolean).join(' ')}</TableCell>
                                            <TableCell>{row.values.email}</TableCell>
                                            <TableCell>
                                                <Chip size="small" color={RESULT_LABELS[row.action].color} label={RESULT_LABELS[row.action].label} />
                                                {row.errors.length > 0 &&
                                                    <Box component="span" sx={{ ml: 1, color: 'error.main' }}>{row.errors.join(' ')}</Box>
                                                }
                                            </TableCell>
                                        </TableRow>
                                    )}
                                </TableBody>
                            </Table>
                        </TableContainer>
                        {count('error') > 0 &&
                            <Typography color="text.secondary">Rows with errors are not imported. Fix them in the file and import again.</Typography>
                        }
                    </>}
                </Stack>
            </DialogContent>
            <DialogActions>
                <Button variant='outlined' sx={{ color: 'text.secondary' }} onClick={onCancel}>Cancel</Button>
                <Button variant='contained'
                    disabled={!emailMapped || toSave === 0}
                    onClick={() => onImport(rows)}>
                    {toSave === 1 ? 'Import 1 person' : `Import ${toSave} people`}
                </Button>
            </DialogActions>
        </Dialog>
    );
}
