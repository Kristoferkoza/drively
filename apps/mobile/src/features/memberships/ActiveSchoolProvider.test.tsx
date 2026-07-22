import { Pressable, Text as RNText } from 'react-native';

import { saveTokens } from '@/lib/auth/storage';
import { fireEvent, mockFetchJson, renderWithProviders, screen } from '@/test';

import { ActiveSchoolProvider, useActiveSchool } from './ActiveSchoolProvider';
import {
    getActiveSchoolUuid,
    setActiveSchoolUuid,
} from './activeSchoolStorage';

// ABAC-01 slice 6: the session serializer also emits server-resolved
// authorization; empty permissions resolve to no attributes and a custom label.
const EMPTY_AUTHORIZATION = {
    roleAttributes: {
        isOwner: false,
        isManager: false,
        isOffice: false,
        isInstructor: false,
    },
    roleLabel: 'Dostęp niestandardowy',
    capabilities: { modules: {}, actions: {} },
    modules: [],
};
const SCHOOL_1 = {
    uuid: 'school-1',
    schoolName: 'OSK Alfa',
    city: 'Warszawa',
    permissions: {},
    ...EMPTY_AUTHORIZATION,
};
const SCHOOL_2 = {
    uuid: 'school-2',
    schoolName: 'OSK Beta',
    city: 'Kraków',
    permissions: {},
    ...EMPTY_AUTHORIZATION,
};

function Probe() {
    const { status, activeSchool, memberships, setActiveSchool } =
        useActiveSchool();
    return (
        <>
            <RNText>{`status:${status}`}</RNText>
            <RNText>{`active:${activeSchool?.uuid ?? '-'}`}</RNText>
            <RNText>{`count:${memberships.length}`}</RNText>
            <Pressable onPress={() => setActiveSchool('school-2')}>
                <RNText>pick-2</RNText>
            </Pressable>
        </>
    );
}

function renderProvider() {
    return renderWithProviders(
        <ActiveSchoolProvider>
            <Probe />
        </ActiveSchoolProvider>,
    );
}

describe('ActiveSchoolProvider', () => {
    beforeEach(async () => {
        await saveTokens('access-1', 'refresh-1');
    });

    it('defaults to the first membership when nothing is persisted', async () => {
        mockFetchJson([SCHOOL_1, SCHOOL_2]);
        renderProvider();

        expect(await screen.findByText('status:ready')).toBeTruthy();
        expect(screen.getByText('active:school-1')).toBeTruthy();
        expect(screen.getByText('count:2')).toBeTruthy();
    });

    it('restores the persisted school when it is still a membership', async () => {
        await setActiveSchoolUuid('school-2');
        mockFetchJson([SCHOOL_1, SCHOOL_2]);
        renderProvider();

        expect(await screen.findByText('active:school-2')).toBeTruthy();
    });

    it('recovers to the first school when the persisted one was removed', async () => {
        await setActiveSchoolUuid('school-gone');
        mockFetchJson([SCHOOL_1, SCHOOL_2]);
        renderProvider();

        expect(await screen.findByText('active:school-1')).toBeTruthy();
        // The stale selection is corrected in storage too.
        expect(await getActiveSchoolUuid()).toBe('school-1');
    });

    it('reports no-school when the user has no memberships', async () => {
        mockFetchJson([]);
        renderProvider();

        expect(await screen.findByText('status:no-school')).toBeTruthy();
        expect(screen.getByText('active:-')).toBeTruthy();
    });

    it('switches and persists the active school', async () => {
        mockFetchJson([SCHOOL_1, SCHOOL_2]);
        renderProvider();

        await screen.findByText('active:school-1');
        fireEvent.press(screen.getByText('pick-2'));

        expect(await screen.findByText('active:school-2')).toBeTruthy();
        expect(await getActiveSchoolUuid()).toBe('school-2');
    });
});
