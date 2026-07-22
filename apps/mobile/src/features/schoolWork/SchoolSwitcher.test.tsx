import { ActiveSchoolProvider } from '@/features/memberships/ActiveSchoolProvider';
import { getActiveSchoolUuid } from '@/features/memberships/activeSchoolStorage';
import { saveTokens } from '@/lib/auth/storage';
import { fireEvent, mockFetchJson, renderWithProviders, screen } from '@/test';

import { SchoolSwitcher } from './SchoolSwitcher';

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

function renderSwitcher() {
    return renderWithProviders(
        <ActiveSchoolProvider>
            <SchoolSwitcher />
        </ActiveSchoolProvider>,
    );
}

describe('SchoolSwitcher', () => {
    beforeEach(async () => {
        await saveTokens('access-1', 'refresh-1');
    });

    it('renders a plain header (no picker) for a single school', async () => {
        mockFetchJson([SCHOOL_1]);
        renderSwitcher();

        expect(await screen.findByText('OSK Alfa')).toBeTruthy();
        expect(screen.queryByLabelText('Zmień szkołę')).toBeNull();
    });

    it('switches and persists the active school from the picker', async () => {
        mockFetchJson([SCHOOL_1, SCHOOL_2]);
        renderSwitcher();

        // Multi-school header is a button; opening it reveals the list.
        const trigger = await screen.findByLabelText('Zmień szkołę');
        fireEvent.press(trigger);

        expect(await screen.findByText('Wybierz szkołę')).toBeTruthy();
        fireEvent.press(screen.getByLabelText('OSK Beta'));

        // Header now reflects the new school and it is persisted.
        expect(await screen.findByText('Kraków')).toBeTruthy();
        expect(await getActiveSchoolUuid()).toBe('school-2');
    });
});
