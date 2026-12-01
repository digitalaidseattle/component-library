// @vitest-environment jsdom
/**
 *  importExport.test.tsx
 *
 *  @copyright 2026 Digital Aid Seattle
 *
 */
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

import { Group, Profile } from '../api';
import { Configuration, GroupService, ImportRow, parseCsv, ProfileService } from '../services';
import { ImportProfilesDialog } from './ImportProfilesDialog';
import { ProfilesListCard } from './ProfilesListCard';

const ada = { id: 'p1', name: 'Ada Lovelace', first_name: 'Ada', last_name: 'Lovelace', email: 'ada@example.org', phone: '=1+1', location: 'Seattle', pic_url: null, status: 'active' } as Profile;
const bob = { id: 'p2', name: 'Bob Byte', first_name: 'Bob', last_name: 'Byte', email: 'bob@example.org', phone: '', location: '', pic_url: null, status: 'active' } as Profile;

const csvFile = (text: string) => new File([text], 'people.csv', { type: 'text/csv' });

function upload(text: string) {
    fireEvent.change(screen.getByTestId('import-file'), { target: { files: [csvFile(text)] } });
}

function readBlob(blob: Blob): Promise<string> {
    return new Promise(resolve => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.readAsText(blob);
    });
}

afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
});

describe('ImportProfilesDialog', () => {

    it('maps columns, previews each row and imports the valid ones', async () => {
        const onImport = vi.fn();
        render(<ImportProfilesDialog open={true} existing={[ada]} onImport={onImport} onCancel={() => { }} />);

        upload('First Name,Last Name,E-mail,Notes\nCy,Former,cy@example.org,hi\nAda,L,ada@example.org,\nNo,Email,,\n');

        expect(await screen.findByText('1 new')).toBeTruthy();
        expect(screen.getByText('1 already exist')).toBeTruthy();
        expect(screen.getByText('1 with errors')).toBeTruthy();
        expect(screen.getByText('Email is missing.')).toBeTruthy();

        // the Notes column is not imported
        expect(within(screen.getByLabelText('Field for Notes').parentElement!).getByText("Don't import")).toBeTruthy();

        fireEvent.click(screen.getByLabelText('Update them (blank cells keep current values)'));
        expect(await screen.findByText('1 to update')).toBeTruthy();

        fireEvent.click(screen.getByText('Import 2 people'));
        const rows: ImportRow[] = onImport.mock.calls[0][0];
        expect(rows.map(r => r.action)).toEqual(['create', 'update', 'error']);
    });

    it('needs an email column before importing', async () => {
        render(<ImportProfilesDialog open={true} existing={[]} onImport={() => { }} onCancel={() => { }} />);

        upload('Name,Contact\nCy Former,cy@example.org\n');

        expect(await screen.findByText('Choose which column holds the email address.')).toBeTruthy();
        expect((screen.getByText('Import 0 people') as HTMLButtonElement).disabled).toBe(true);

        fireEvent.mouseDown(screen.getByLabelText('Field for Contact'));
        fireEvent.click(within(screen.getByRole('listbox')).getByText('Email'));

        expect(await screen.findByText('Import 1 person')).toBeTruthy();
        expect((screen.getByText('Import 1 person') as HTMLButtonElement).disabled).toBe(false);
    });

    it('explains an empty file', async () => {
        render(<ImportProfilesDialog open={true} existing={[]} onImport={() => { }} onCancel={() => { }} />);

        upload('Name,Email\n');

        expect(await screen.findByText('The file needs a header row and at least one person.')).toBeTruthy();
    });
});

describe('ProfilesListCard import and export', () => {

    let profileService: ProfileService;
    let groupService: GroupService;

    beforeEach(() => {
        profileService = new ProfileService({} as any, {} as any, {} as any);
        groupService = new GroupService({} as any, {} as any);
        vi.spyOn(profileService, 'getAll').mockResolvedValue([ada, bob]);
        vi.spyOn(profileService, 'getRolesByProfile').mockResolvedValue(new Map([['p1', ['leader']]]));
        vi.spyOn(profileService, 'importProfiles').mockResolvedValue({ created: 1, updated: 0, skipped: 0, failed: 0 });
        vi.spyOn(groupService, 'getAll').mockResolvedValue([{ id: 'g1', name: 'Board', members: [ada] } as Group]);
        Configuration.props({ profileService, groupService });
    });

    it('imports through the dialog and reloads the list', async () => {
        render(<MemoryRouter><ProfilesListCard /></MemoryRouter>);
        await screen.findByText('Ada Lovelace');

        fireEvent.click(screen.getByLabelText('Import from CSV'));
        upload('Name,Email\nCy Former,cy@example.org\n');
        fireEvent.click(await screen.findByText('Import 1 person'));

        await waitFor(() => expect(profileService.importProfiles).toHaveBeenCalledOnce());
        await waitFor(() => expect(profileService.getAll).toHaveBeenCalledTimes(2));
    });

    it('exports the people shown with roles and groups', async () => {
        let blob: Blob | undefined;
        URL.createObjectURL = vi.fn((b: Blob) => { blob = b; return 'blob:people'; }) as any;
        URL.revokeObjectURL = vi.fn();
        const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => { });

        render(<MemoryRouter><ProfilesListCard /></MemoryRouter>);
        await screen.findByText('Ada Lovelace');
        fireEvent.change(screen.getByLabelText('Search'), { target: { value: 'ada' } });
        fireEvent.click(screen.getByLabelText('Export to CSV'));

        await waitFor(() => expect(click).toHaveBeenCalledOnce());
        const link = click.mock.instances[0] as unknown as HTMLAnchorElement;
        expect(link.download).toMatch(/^people-\d{4}-\d{2}-\d{2}\.csv$/);

        const rows = parseCsv(await readBlob(blob!));
        expect(rows).toEqual([
            ['Display Name', 'First Name', 'Last Name', 'Email', 'Phone', 'Location', 'Status', 'Roles', 'Groups'],
            ['Ada Lovelace', 'Ada', 'Lovelace', 'ada@example.org', "'=1+1", 'Seattle', 'active', 'leader', 'Board']
        ]);
    });
});
