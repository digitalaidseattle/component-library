// @vitest-environment jsdom
/**
 *  components.test.tsx
 *
 *  @copyright 2026 Digital Aid Seattle
 *
 */
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

import { Profile } from '../api';
import { Configuration, GroupService, ProfileService } from '../services';
import { matchesSearch, ProfilesListCard } from './ProfilesListCard';
import { ProfileDetailCard } from './ProfileDetailCard';

const ada = { id: 'p1', name: 'Ada Lovelace', first_name: 'Ada', last_name: 'Lovelace', email: 'ada@example.org', phone: '555-0101', location: 'Seattle', pic_url: null, status: 'active' } as Profile;
const bob = { id: 'p2', name: 'Bob Byte', first_name: 'Bob', last_name: 'Byte', email: 'bob@example.org', phone: '', location: '', pic_url: null, status: 'active' } as Profile;
const cy = { id: 'p3', name: 'Cy Former', first_name: 'Cy', last_name: 'Former', email: 'cy@example.org', phone: '', location: '', pic_url: null, status: 'inactive' } as Profile;

let profileService: ProfileService;

beforeEach(() => {
    profileService = new ProfileService({} as any, {} as any, {} as any);
    vi.spyOn(profileService, 'getAll').mockResolvedValue([ada, bob, cy]);
    vi.spyOn(profileService, 'getRolesByProfile').mockResolvedValue(new Map([['p1', ['leader']], ['p2', []]]));
    vi.spyOn(profileService, 'create').mockImplementation(async (p) => p!);
    vi.spyOn(profileService, 'save').mockImplementation(async (p) => p);
    vi.spyOn(profileService, 'delete').mockResolvedValue();
    Configuration.props({
        profileService,
        groupService: new GroupService({} as any, {} as any)
    });
});

afterEach(cleanup);

const renderList = (props = {}) => render(<MemoryRouter><ProfilesListCard {...props} /></MemoryRouter>);

describe('matchesSearch', () => {
    it('matches name, email and phone, ignoring case', () => {
        expect(matchesSearch(ada, '')).toBe(true);
        expect(matchesSearch(ada, 'LOVE')).toBe(true);
        expect(matchesSearch(ada, 'ada@')).toBe(true);
        expect(matchesSearch(ada, '0101')).toBe(true);
        expect(matchesSearch(ada, 'bob')).toBe(false);
    });
});

describe('ProfilesListCard', () => {

    it('shows active people by default', async () => {
        renderList();

        expect(await screen.findByText('Ada Lovelace')).toBeTruthy();
        expect(screen.getByText('Bob Byte')).toBeTruthy();
        expect(screen.queryByText('Cy Former')).toBeNull();
    });

    it('filters by search text', async () => {
        renderList();
        await screen.findByText('Ada Lovelace');

        fireEvent.change(screen.getByLabelText('Search'), { target: { value: 'bob' } });

        expect(screen.queryByText('Ada Lovelace')).toBeNull();
        expect(screen.getByText('Bob Byte')).toBeTruthy();
    });

    it('shows inactive people when the status filter is changed', async () => {
        renderList();
        await screen.findByText('Ada Lovelace');

        fireEvent.mouseDown(screen.getByRole('combobox', { name: 'Status' }));
        fireEvent.click(within(screen.getByRole('listbox')).getByText('All'));

        expect(await screen.findByText('Cy Former')).toBeTruthy();
    });

    it('adds a person through the dialog', async () => {
        renderList();
        await screen.findByText('Ada Lovelace');

        fireEvent.click(screen.getByLabelText('Add person'));
        const dialog = await screen.findByRole('dialog');
        fireEvent.change(within(dialog).getByLabelText('First Name'), { target: { value: 'Dee' } });
        fireEvent.change(within(dialog).getByLabelText('Email'), { target: { value: 'dee@example.org' } });
        fireEvent.click(within(dialog).getByText('OK'));

        await waitFor(() => expect(profileService.create).toHaveBeenCalledOnce());
        const created = vi.mocked(profileService.create).mock.calls[0][0]!;
        expect(created.first_name).toBe('Dee');
        expect(created.email).toBe('dee@example.org');
        expect(created.status).toBe('active');
        expect(profileService.getAll).toHaveBeenCalledTimes(2);
    });

    it('shows roles and filters by role', async () => {
        renderList();
        await screen.findByText('Ada Lovelace');
        expect(screen.getByText('leader')).toBeTruthy();

        fireEvent.mouseDown(screen.getByRole('combobox', { name: 'Role' }));
        fireEvent.click(within(screen.getByRole('listbox')).getByText('leader'));

        await waitFor(() => expect(screen.queryByText('Bob Byte')).toBeNull());
        expect(screen.getByText('Ada Lovelace')).toBeTruthy();
    });

    it('offers the venture role list in the role filter', async () => {
        Configuration.props({
            profileService,
            groupService: new GroupService({} as any, {} as any, ['leader', 'driver'])
        });
        renderList();
        await screen.findByText('Ada Lovelace');

        fireEvent.mouseDown(screen.getByRole('combobox', { name: 'Role' }));
        const options = within(screen.getByRole('listbox')).getAllByRole('option').map(o => o.textContent);
        expect(options).toEqual(['Any role', 'leader', 'driver']);
    });

    it('shows venture columns', async () => {
        renderList({ extraColumns: [{ field: 'waiver', headerName: 'Waiver' }] });

        expect(await screen.findByText('Waiver')).toBeTruthy();
    });
});

describe('ProfileDetailCard', () => {

    it('shows the profile and venture content', () => {
        render(<ProfileDetailCard profile={ada}><div>Waiver signed</div></ProfileDetailCard>);

        expect(screen.getByText('Ada Lovelace')).toBeTruthy();
        expect(screen.getByText('ada@example.org')).toBeTruthy();
        expect(screen.getByText('Active')).toBeTruthy();
        expect(screen.getByText('Waiver signed')).toBeTruthy();
    });

    it('saves edits and reports the saved profile', async () => {
        const onChange = vi.fn();
        render(<ProfileDetailCard profile={ada} onChange={onChange} />);

        fireEvent.click(screen.getByLabelText('Edit'));
        const dialog = await screen.findByRole('dialog');
        fireEvent.change(within(dialog).getByLabelText('Phone'), { target: { value: '555-0199' } });
        fireEvent.click(within(dialog).getByText('OK'));

        await waitFor(() => expect(onChange).toHaveBeenCalledOnce());
        expect(vi.mocked(profileService.save).mock.calls[0][0].phone).toBe('555-0199');
        expect(onChange.mock.calls[0][0].phone).toBe('555-0199');
    });
});
