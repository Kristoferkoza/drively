import { router } from 'expo-router';

import { useActiveSchool } from '@/features/memberships/ActiveSchoolProvider';
import {
    buildSchoolPolicy,
    fireEvent,
    renderWithProviders,
    screen,
} from '@/test';

import SchoolWorkSectionScreen from '../../app/(app)/szkola/[section]';

/**
 * What this screen must not get wrong.
 *
 * Every slug the registry lists for mobile has a concrete route of its own, so
 * the only thing this catch-all renders in this build is a refusal, and it is
 * reached the way refusals are reached: a notification or a link kept from an
 * older build opens it as the root of the stack, with no back arrow over it.
 * A refusal with no way out leaves closing the app as the only move
 * (QA-MOBILE-029), which is the defect these tests pin.
 *
 * The gate itself is not re-tested here (SchoolGate.test.tsx owns the four
 * states); what is pinned is that the way out is on every state a user can
 * land in, and that it leads somewhere that is not the same refusal again.
 */
let mockSlug = 'nieznana-sekcja';

jest.mock('expo-router', () => ({
    Stack: { Screen: () => null },
    router: { dismissTo: jest.fn() },
    useLocalSearchParams: () => ({ section: mockSlug }),
}));

jest.mock('@/features/memberships/ActiveSchoolProvider', () => ({
    useActiveSchool: jest.fn(),
}));

const mockedUseActiveSchool = useActiveSchool as jest.MockedFunction<
    typeof useActiveSchool
>;
const mockedDismissTo = router.dismissTo as jest.MockedFunction<
    typeof router.dismissTo
>;

type ActiveSchool = ReturnType<typeof useActiveSchool>;

const givenSchool = (
    status: 'loading' | 'error' | 'no-school' | 'ready',
    modules: string[] = [],
) =>
    mockedUseActiveSchool.mockReturnValue({
        status,
        activeSchool:
            status === 'ready'
                ? {
                      uuid: 'school-1',
                      schoolName: 'OSK Alfa',
                      city: 'Warszawa',
                      ...buildSchoolPolicy([], {}, modules),
                  }
                : null,
        refetch: jest.fn(),
    } as unknown as ActiveSchool);

describe('SchoolWorkSectionScreen', () => {
    beforeEach(() => {
        mockSlug = 'nieznana-sekcja';
    });

    it('leaves the denied state with a way back to the work hub', () => {
        givenSchool('ready', ['students']);

        renderWithProviders(<SchoolWorkSectionScreen />);

        expect(screen.getByText('Brak dostępu')).toBeTruthy();

        fireEvent.press(screen.getByText('Wróć do panelu szkoły'));

        // dismissTo, not replace: this screen sits over the tab entry the user
        // came from, and replacing it would leave that entry orphaned
        // underneath (QA-MOBILE-031).
        expect(mockedDismissTo).toHaveBeenCalledWith('/praca');
    });

    it('sends a user who works nowhere to the start tab, not to the work hub', () => {
        // The work hub answers this user with the same "Brak szkoły", and its
        // tab is not even in the bar, so pointing there is another dead end.
        givenSchool('no-school');

        renderWithProviders(<SchoolWorkSectionScreen />);

        expect(screen.getByText('Brak szkoły')).toBeTruthy();

        fireEvent.press(screen.getByText('Wróć na start'));

        expect(mockedDismissTo).toHaveBeenCalledWith('/');
    });

    it('keeps the retry on the error state and adds the way out beside it', () => {
        givenSchool('error');

        renderWithProviders(<SchoolWorkSectionScreen />);

        expect(screen.getByText('Spróbuj ponownie')).toBeTruthy();
        expect(screen.getByText('Wróć na start')).toBeTruthy();
    });

    it('holds the way out back while the memberships are still loading', () => {
        givenSchool('loading');

        renderWithProviders(<SchoolWorkSectionScreen />);

        expect(screen.queryByRole('button')).toBeNull();
    });

    it('names where a section without a mobile screen is worked on today', () => {
        givenSchool('ready', ['students']);
        mockSlug = 'kursanci';

        renderWithProviders(<SchoolWorkSectionScreen />);

        expect(screen.getByText('W przygotowaniu')).toBeTruthy();
        expect(screen.getByText(/w panelu szkoły w przeglądarce/)).toBeTruthy();
        // The way out is not confined to the refusals: this branch can be
        // a stack root too, so it carries the same button.
        expect(screen.getByText('Wróć do panelu szkoły')).toBeTruthy();
    });
});
