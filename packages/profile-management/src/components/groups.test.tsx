// @vitest-environment jsdom
/**
 *  groups.test.tsx
 *
 *  @copyright 2026 Digital Aid Seattle
 *
 */
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

import { Group, Membership, Profile } from '../api';
import { Configuration, GroupService, ProfileService } from '../services';
import { GroupDetailCard } from './GroupDetailCard';
import { GroupsListCard, matchesGroupSearch } from './GroupsListCard';
import { ProfileGroups } from './ProfileGroups';

const person = (id: string, name: string, status = 'active') =>
    ({ id, name, first_name: '', last_name: '', email: `${id}@example.org`, phone: '', location: '', pic_url: null, status } as Profile);

const ada = person('p1', 'Ada Lovelace');
const bob = person('p2', 'Bob Byte');
const cy = person('p3', 'Cy Former', 'inactive');

const teamA = { id: 'g1', name: 'Team A', type: 'team', description: 'Food bank shifts', pic_url: null, status: 'active', members: [ada] } as Group;
const board = { id: 'g2', name: 'Board', type: 'committee', description: '', pic_url: null, status: 'active', members: [ada, bob] } as Group;
const oldTeam = { id: 'g3', name: 'Old Team', type: 'team', description: '', pic_url: null, status: 'inactive', members: [] } as Group;

let profileService: ProfileService;
let groupService: GroupService;

beforeEach(() => {
    profileService = new ProfileService({} as any, {} as any, {} as any);
    groupService = new GroupService({} as any, {} as any);
    vi.spyOn(profileService, 'getAllActive').mockResolvedValue([ada, bob]);
    vi.spyOn(profileService, 'getGroups').mockResolvedValue([teamA, board]);
    vi.spyOn(groupService, 'getAll').mockResolvedValue([teamA, board, oldTeam]);
    vi.spyOn(groupService, 'create').mockImplementation(async (g) => g!);
    vi.spyOn(groupService, 'save').mockImplementation(async (g) => ({ ...g, members: undefined }));
    vi.spyOn(groupService, 'getMemberships').mockResolvedValue([
        { id: 'm1', group_id: 'g1', profile_id: 'p1', roles: ['leader'] } as Membership
    ]);
    vi.spyOn(groupService, 'addProfiles').mockImplementation(async (g, ps) => ({ ...g, members: [...g.members!, ...ps] }));
    vi.spyOn(groupService, 'setRoles').mockImplementation(async (g, p, roles) =>
        ({ id: 'm1', group_id: g.id, profile_id: p.id, roles } as Membership));
    vi.spyOn(groupService, 'removeProfiles').mockImplementation(async (g, ps) =>
        ({ ...g, members: g.members!.filter(m => !ps.some(p => p.id === m.id)) }));
    Configuration.props({ profileService, groupService });
});

afterEach(cleanup);

describe('matchesGroupSearch', () => {
    it('matches name, type and description', () => {
        expect(matchesGroupSearch(teamA, 'team')).toBe(true);
        expect(matchesGroupSearch(teamA, 'FOOD')).toBe(true);
        expect(matchesGroupSearch(board, 'committee')).toBe(true);
        expect(matchesGroupSearch(board, 'food')).toBe(false);
    });
});

describe('GroupsListCard', () => {

    it('shows active groups with member counts', async () => {
        render(<MemoryRouter><GroupsListCard /></MemoryRouter>);

        expect(await screen.findByText('Team A')).toBeTruthy();
        expect(screen.getByText('Board')).toBeTruthy();
        expect(screen.queryByText('Old Team')).toBeNull();
        const boardRow = screen.getByText('Board').closest('[role="row"]') as HTMLElement;
        expect(within(boardRow).getByText('2')).toBeTruthy();
    });

    it('adds a group through the dialog', async () => {
        render(<MemoryRouter><GroupsListCard /></MemoryRouter>);
        await screen.findByText('Team A');

        fireEvent.click(screen.getByLabelText('Add group'));
        const dialog = await screen.findByRole('dialog');
        fireEvent.change(within(dialog).getByLabelText('Name'), { target: { value: 'Drivers' } });
        fireEvent.click(within(dialog).getByText('OK'));

        await waitFor(() => expect(groupService.create).toHaveBeenCalledOnce());
        expect(vi.mocked(groupService.create).mock.calls[0][0]!.name).toBe('Drivers');
    });
});

describe('GroupDetailCard', () => {

    it('shows members with their roles', async () => {
        render(<GroupDetailCard group={teamA} />);

        expect(screen.getByText('Members (1)')).toBeTruthy();
        expect(screen.getByText('Ada Lovelace')).toBeTruthy();
        expect(await screen.findByText('leader')).toBeTruthy();
    });

    it('adds members who are not already in the group', async () => {
        const onChange = vi.fn();
        render(<GroupDetailCard group={teamA} onChange={onChange} />);

        fireEvent.click(screen.getByLabelText('Add members'));
        const dialog = await screen.findByRole('dialog');
        fireEvent.mouseDown(within(dialog).getByLabelText('People'));
        const options = await screen.findAllByRole('option');
        expect(options.map(o => o.textContent)).toEqual(['Bob Byte (p2@example.org)']);

        fireEvent.click(options[0]);
        const rolesInput = within(dialog).getByLabelText('Roles (optional)');
        fireEvent.change(rolesInput, { target: { value: 'driver' } });
        fireEvent.keyDown(rolesInput, { key: 'Enter' });
        fireEvent.click(within(dialog).getByText('Add'));

        await waitFor(() => expect(onChange).toHaveBeenCalledOnce());
        expect(vi.mocked(groupService.addProfiles).mock.calls[0][1]).toEqual([bob]);
        expect(vi.mocked(groupService.addProfiles).mock.calls[0][2]).toEqual(['driver']);
        expect(onChange.mock.calls[0][0].members).toEqual([ada, bob]);
    });

    it('edits a member\'s roles from the venture list', async () => {
        groupService.roles = ['leader', 'driver'];
        render(<GroupDetailCard group={teamA} />);
        await screen.findByText('leader');

        fireEvent.click(screen.getByLabelText('Edit roles for Ada Lovelace'));
        const dialog = await screen.findByRole('dialog');
        expect(within(dialog).getByText('Roles for Ada Lovelace in Team A')).toBeTruthy();
        fireEvent.mouseDown(within(dialog).getByLabelText('Roles'));
        fireEvent.click(await screen.findByRole('option', { name: 'driver' }));
        fireEvent.click(within(dialog).getByText('Save'));

        await waitFor(() => expect(groupService.setRoles).toHaveBeenCalledOnce());
        expect(vi.mocked(groupService.setRoles).mock.calls[0][2]).toEqual(['leader', 'driver']);
        expect(await screen.findByText('driver')).toBeTruthy();
    });

    it('removes a member after confirming', async () => {
        const onChange = vi.fn();
        render(<GroupDetailCard group={board} onChange={onChange} />);

        fireEvent.click(screen.getByLabelText('Remove Bob Byte'));
        const dialog = await screen.findByRole('dialog');
        expect(within(dialog).getByText('Remove Bob Byte from Board?')).toBeTruthy();
        fireEvent.click(within(dialog).getByText('OK'));

        await waitFor(() => expect(onChange).toHaveBeenCalledOnce());
        expect(vi.mocked(groupService.removeProfiles).mock.calls[0][1]).toEqual([bob]);
        expect(onChange.mock.calls[0][0].members).toEqual([ada]);
    });

    it('keeps members after editing the group', async () => {
        const onChange = vi.fn();
        render(<GroupDetailCard group={teamA} onChange={onChange} />);

        fireEvent.click(screen.getByLabelText('Edit'));
        const dialog = await screen.findByRole('dialog');
        fireEvent.change(within(dialog).getByLabelText('Description'), { target: { value: 'Saturday shifts' } });
        fireEvent.click(within(dialog).getByText('OK'));

        await waitFor(() => expect(onChange).toHaveBeenCalledOnce());
        expect(onChange.mock.calls[0][0].description).toBe('Saturday shifts');
        expect(onChange.mock.calls[0][0].members).toEqual([ada]);
    });
});

describe('ProfileGroups', () => {
    it('lists the groups a person belongs to', async () => {
        render(<MemoryRouter><ProfileGroups profile={ada} /></MemoryRouter>);

        expect(await screen.findByText('Board')).toBeTruthy();
        expect(screen.getByText('Team A')).toBeTruthy();
        expect(profileService.getGroups).toHaveBeenCalledWith(ada);
    });
});
