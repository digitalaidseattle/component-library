/**
 *  profileImport.test.ts
 *
 *  @copyright 2026 Digital Aid Seattle
 *
 */
import { describe, expect, it, vi } from 'vitest';
import { MembershipsDao, Profile, ProfileDao } from '../api/types';
import { escapeCsvCell, parseCsv, toCsv } from './csv';
import { buildImportRows, guessMapping, profilesToRows, toProfile } from './profileImport';
import { ProfileService } from './ProfileService';

const ada = {
    id: 'p1', name: 'Ada Lovelace', first_name: 'Ada', last_name: 'Lovelace', email: 'ada@example.org',
    phone: '555-0101', location: 'Seattle', pic_url: null, status: 'active'
} as Profile;

describe('csv', () => {

    it('parses quotes, commas, line breaks, CRLF and a BOM', () => {
        const text = '﻿name,notes\r\n"Lovelace, Ada","said ""hi""\nthen left"\r\n\r\nBob,\n';
        expect(parseCsv(text)).toEqual([
            ['name', 'notes'],
            ['Lovelace, Ada', 'said "hi"\nthen left'],
            ['Bob', '']
        ]);
    });

    it('handles a file without a trailing newline', () => {
        expect(parseCsv('a,b\n1,2')).toEqual([['a', 'b'], ['1', '2']]);
    });

    it('quotes cells that need it', () => {
        expect(escapeCsvCell('plain')).toBe('plain');
        expect(escapeCsvCell('a,b')).toBe('"a,b"');
        expect(escapeCsvCell('say "hi"')).toBe('"say ""hi"""');
        expect(escapeCsvCell(null)).toBe('');
    });

    it('stops spreadsheet apps from running cells as formulas', () => {
        expect(escapeCsvCell('=HYPERLINK("http://evil")')).toBe(`"'=HYPERLINK(""http://evil"")"`);
        expect(escapeCsvCell('+1 206 555 0101')).toBe(`'+1 206 555 0101`);
        expect(escapeCsvCell('@SUM(A1)')).toBe(`'@SUM(A1)`);
    });

    it('round-trips through toCsv and parseCsv', () => {
        const rows = [['a', 'b, c'], ['line\nbreak', 'quote "x"']];
        expect(parseCsv(toCsv(rows))).toEqual(rows);
    });
});

describe('guessMapping', () => {
    it('matches common header spellings', () => {
        expect(guessMapping(['First Name', 'last_name', 'E-mail', 'Mobile', 'Notes', 'STATUS']))
            .toEqual(['first_name', 'last_name', 'email', 'phone', null, 'status']);
    });

    it('uses each field once', () => {
        expect(guessMapping(['Email', 'Email Address'])).toEqual(['email', null]);
    });

    it('recognizes its own export headers', () => {
        expect(guessMapping(profilesToRows([])[0]))
            .toEqual(['name', 'first_name', 'last_name', 'email', 'phone', 'location', 'status', null, null]);
    });
});

describe('buildImportRows', () => {
    const mapping = guessMapping(['First Name', 'Last Name', 'Email', 'Status']);

    it('creates new people and matches existing ones by email', () => {
        const rows = buildImportRows([
            ['Bob', 'Byte', 'bob@example.org', ''],
            ['Ada', 'L', 'ADA@example.org', 'active']
        ], mapping, [ada], 'skip');

        expect(rows.map(r => r.action)).toEqual(['create', 'skip']);
        expect(rows[1].existing).toBe(ada);
        expect(rows[0].line).toBe(2);
    });

    it('updates existing people when asked', () => {
        const rows = buildImportRows([['Ada', 'L', 'ada@example.org', '']], mapping, [ada], 'update');
        expect(rows[0].action).toBe('update');
    });

    it('flags missing and invalid emails, duplicates, missing names and bad statuses', () => {
        const rows = buildImportRows([
            ['Cy', 'Former', '', ''],
            ['Dee', 'Dot', 'not-an-email', ''],
            ['Eve', 'One', 'eve@example.org', ''],
            ['Eve', 'Two', 'EVE@example.org', ''],
            ['', '', 'nameless@example.org', ''],
            ['Fay', 'Fig', 'fay@example.org', 'paused']
        ], mapping, [], 'skip');

        expect(rows.map(r => r.action)).toEqual(['error', 'error', 'create', 'error', 'error', 'error']);
        expect(rows[0].errors).toEqual(['Email is missing.']);
        expect(rows[1].errors).toEqual(['"not-an-email" is not a valid email.']);
        expect(rows[3].errors).toEqual(['Same email as line 4.']);
        expect(rows[4].errors).toEqual(['Name is missing.']);
        expect(rows[5].errors).toEqual(['Status "paused" should be active or inactive.']);
    });

    it('ignores unmapped columns and short rows', () => {
        const rows = buildImportRows([['Gus', 'Grey']], [null, 'first_name', 'email'], [], 'skip');
        expect(rows[0].values).toEqual({ first_name: 'Grey', email: '' });
    });
});

describe('toProfile', () => {
    const empty = { ...ada, id: 'new', name: '', first_name: '', last_name: '', email: '', phone: '', location: '', status: 'active' } as Profile;

    it('builds a new profile', () => {
        const [row] = buildImportRows([['Bob', 'Bob@Example.org', 'inactive']],
            ['first_name', 'email', 'status'], [], 'skip');
        const profile = toProfile(row, empty);
        expect(profile).toMatchObject({ id: 'new', first_name: 'Bob', email: 'bob@example.org', status: 'inactive' });
    });

    it('keeps existing values where the import cell is blank', () => {
        const [row] = buildImportRows([['', 'ada@example.org', '206-555-0199', '']],
            ['location', 'email', 'phone', 'status'], [{ ...ada, status: 'inactive' }], 'update');
        const profile = toProfile(row, empty);
        expect(profile).toMatchObject({ id: 'p1', location: 'Seattle', phone: '206-555-0199', status: 'inactive', name: 'Ada Lovelace' });
    });
});

describe('ProfileService.importProfiles', () => {

    it('creates and updates checked rows and counts the rest', async () => {
        const dao = {
            insert: vi.fn().mockImplementation(async (p) => p),
            upsert: vi.fn().mockImplementation(async (p) => p)
        } as unknown as ProfileDao;
        const service = new ProfileService(dao, {} as any, {} as MembershipsDao);
        const rows = buildImportRows([
            ['Bob', 'Byte', 'bob@example.org', ''],
            ['Ada', 'L', 'ada@example.org', ''],
            ['Cy', 'Former', '', ''],
            ['Dee', 'Dot', 'dee@example.org', '']
        ], guessMapping(['First Name', 'Last Name', 'Email', 'Status']), [ada], 'update');
        vi.mocked(dao.insert).mockImplementation(async (p) => {
            if (p.email === 'dee@example.org') throw new Error('db down');
            return p;
        });

        const summary = await service.importProfiles(rows);

        expect(summary).toEqual({ created: 1, updated: 1, skipped: 1, failed: 1 });
        expect(vi.mocked(dao.insert).mock.calls[0][0].name).toBe('Bob Byte');
        expect(vi.mocked(dao.upsert).mock.calls[0][0]).toMatchObject({ id: 'p1', last_name: 'L', name: 'Ada Lovelace' });
    });
});

describe('profilesToRows', () => {
    it('includes roles and groups', () => {
        const rows = profilesToRows([ada], new Map([['p1', ['leader', 'driver']]]), new Map([['p1', ['Board']]]));
        expect(rows[1]).toEqual(['Ada Lovelace', 'Ada', 'Lovelace', 'ada@example.org', '555-0101', 'Seattle', 'active', 'leader; driver', 'Board']);
    });
});
