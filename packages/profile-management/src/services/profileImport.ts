/**
 *  profileImport.ts
 *
 *  Turns CSV rows into profiles to create or update, and profiles into CSV.
 *
 *  @copyright 2026 Digital Aid Seattle
 *
 */
import { Identifier } from "@digitalaidseattle/core";
import { Profile, Status } from "../api/types";

export type ImportField = 'name' | 'first_name' | 'last_name' | 'email' | 'phone' | 'location' | 'status';

export const IMPORT_FIELDS: { field: ImportField, label: string }[] = [
    { field: 'name', label: 'Display Name' },
    { field: 'first_name', label: 'First Name' },
    { field: 'last_name', label: 'Last Name' },
    { field: 'email', label: 'Email' },
    { field: 'phone', label: 'Phone' },
    { field: 'location', label: 'Location' },
    { field: 'status', label: 'Status' }
];

// column index in the CSV -> profile field, or null to ignore the column
export type ColumnMapping = (ImportField | null)[];

export type ExistingAction = 'skip' | 'update';

export type ImportRow = {
    line: number;               // line number in the file, for messages
    values: Partial<Record<ImportField, string>>;
    errors: string[];
    action: 'create' | 'update' | 'skip' | 'error';
    existing?: Profile;
}

const ALIASES: Record<ImportField, string[]> = {
    name: ['name', 'display name', 'full name', 'displayname', 'fullname'],
    first_name: ['first name', 'firstname', 'first', 'given name'],
    last_name: ['last name', 'lastname', 'last', 'surname', 'family name'],
    email: ['email', 'email address', 'e-mail', 'mail'],
    phone: ['phone', 'phone number', 'mobile', 'cell', 'telephone'],
    location: ['location', 'city', 'address'],
    status: ['status', 'active']
};

const normalize = (header: string) => header.trim().toLowerCase().replace(/[_-]+/g, ' ').replace(/\s+/g, ' ');

// Guesses which profile field each CSV header holds. Each field is used once.
export function guessMapping(headers: string[]): ColumnMapping {
    const used = new Set<ImportField>();
    return headers.map(header => {
        const key = normalize(header);
        const match = (Object.keys(ALIASES) as ImportField[])
            .find(field => !used.has(field) && ALIASES[field].map(normalize).includes(key));
        if (match) {
            used.add(match);
        }
        return match ?? null;
    });
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function parseStatus(value: string | undefined): Status | null {
    const v = (value ?? '').trim().toLowerCase();
    if (v === '' || v === 'active' || v === 'yes' || v === 'true') {
        return 'active';
    }
    if (v === 'inactive' || v === 'no' || v === 'false') {
        return 'inactive';
    }
    return null;
}

// Checks each data row and decides whether it creates, updates or skips a profile.
// Existing people are matched by email, ignoring case.
export function buildImportRows(
    rows: string[][],
    mapping: ColumnMapping,
    existing: Profile[],
    onExisting: ExistingAction
): ImportRow[] {
    const byEmail = new Map(existing
        .filter(p => p.email)
        .map(p => [p.email.trim().toLowerCase(), p]));
    const seen = new Map<string, number>();

    return rows.map((cells, index) => {
        const line = index + 2; // header is line 1
        const values: Partial<Record<ImportField, string>> = {};
        mapping.forEach((field, col) => {
            if (field) {
                values[field] = (cells[col] ?? '').trim();
            }
        });

        const errors: string[] = [];
        const email = (values.email ?? '').toLowerCase();
        if (!email) {
            errors.push('Email is missing.');
        } else if (!EMAIL.test(email)) {
            errors.push(`"${values.email}" is not a valid email.`);
        } else if (seen.has(email)) {
            errors.push(`Same email as line ${seen.get(email)}.`);
        }
        if (email && !seen.has(email)) {
            seen.set(email, line);
        }
        if (!values.name && !values.first_name && !values.last_name) {
            errors.push('Name is missing.');
        }
        if (parseStatus(values.status) === null) {
            errors.push(`Status "${values.status}" should be active or inactive.`);
        }

        const match = email ? byEmail.get(email) : undefined;
        const action = errors.length > 0
            ? 'error'
            : match ? (onExisting === 'update' ? 'update' : 'skip') : 'create';
        return { line, values, errors, action, existing: match };
    });
}

// The profile to save for a row. Updates keep existing values where the cell is blank.
export function toProfile(row: ImportRow, empty: Profile): Profile {
    const base = row.existing ?? empty;
    const merged: Profile = { ...base };
    (Object.keys(row.values) as ImportField[]).forEach(field => {
        const value = row.values[field];
        if (field === 'status') {
            if (value || !row.existing) {
                merged.status = parseStatus(value)!;
            }
        } else if (value) {
            (merged as any)[field] = field === 'email' ? value.toLowerCase() : value;
        }
    });
    return merged;
}

export type ImportSummary = { created: number, updated: number, skipped: number, failed: number };

export const EXPORT_HEADERS = ['Display Name', 'First Name', 'Last Name', 'Email', 'Phone', 'Location', 'Status', 'Roles', 'Groups'];

export function profilesToRows(
    profiles: Profile[],
    rolesByProfile: Map<Identifier, string[]> = new Map(),
    groupsByProfile: Map<Identifier, string[]> = new Map()
): string[][] {
    return [
        EXPORT_HEADERS,
        ...profiles.map(p => [
            p.name, p.first_name, p.last_name, p.email, p.phone, p.location, p.status,
            (rolesByProfile.get(p.id!) ?? []).join('; '),
            (groupsByProfile.get(p.id!) ?? []).join('; ')
        ])
    ];
}
