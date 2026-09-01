import { type ReactNode } from 'react';

import { within } from '@testing-library/react-native';

import {
    fetchSchoolCalendarRange,
    type CalendarEvent,
} from '@/features/schoolWork/calendarApi';
import { fireEvent, renderWithProviders, screen } from '@/test';

import SchoolLessonsCalendarScreen from '../../app/(app)/szkola/zajecia';

/*
 * The three claims this header makes, and the payload that can falsify each.
 *
 * `build_school_calendar_range` filters lessons by overlap only and applies no
 * status filter, so a cancelled lesson, an expired one and a no-show all arrive
 * as `type: 'lesson'`. The counters, the "Najbliższa" value and the single row
 * marker are the screen's own statements about that payload, and each of them
 * was wrong in a way that looked authoritative because it sits at the top.
 */
jest.mock('expo-router', () => ({
    Stack: { Screen: () => null },
    router: { push: jest.fn() },
}));

jest.mock('@/features/memberships/SchoolGate', () => ({
    useSchoolAccess: () => ({
        activeSchool: { uuid: 'school-1', schoolName: 'OSK Testowa' },
        schoolUuid: 'school-1',
        allowed: true,
        status: 'ready',
        refetch: jest.fn(),
    }),
    SchoolGate: ({ children }: { children: ReactNode }) => children,
}));

jest.mock('@/features/schoolWork/calendarApi', () => ({
    fetchSchoolCalendarRange: jest.fn(),
}));

// The marker bar is decorative: the word beside it says the same thing, and the
// row's accessibility label repeats it. Queries have to reach for hidden
// elements on purpose, which is itself the proof that the bar is hidden.
const HIDDEN = { includeHiddenElements: true } as const;

const mockedFetch = fetchSchoolCalendarRange as jest.MockedFunction<
    typeof fetchSchoolCalendarRange
>;

const event = (overrides: Partial<CalendarEvent>): CalendarEvent => ({
    type: 'lesson',
    uuid: 'l-1',
    date: '2026-09-01',
    startTime: '08:00',
    endTime: '09:00',
    title: 'Kursant',
    subtitle: 'Kurs kat. B',
    status: 'scheduled',
    statusLabel: 'Zaplanowana i potwierdzona',
    tone: 'primary',
    ...overrides,
});

const CANCELLED = event({
    uuid: 'l-cancel',
    title: 'Jan Kowalski',
    date: '2026-09-01',
    startTime: '14:00',
    endTime: '15:00',
    status: 'cancelled',
    statusLabel: 'Odwołana',
    tone: 'muted',
});

const NEXT_DRIVE = event({
    uuid: 'l-next',
    title: 'Anna Nowak',
    date: '2026-09-02',
    startTime: '08:00',
    endTime: '09:30',
});

// Tone `destructive` from the lesson side of the payload: a real failure.
const NO_SHOW = event({
    uuid: 'l-noshow',
    title: 'Piotr Wisniewski',
    date: '2026-08-31',
    startTime: '10:00',
    endTime: '11:00',
    status: 'no_show',
    statusLabel: 'Nieobecność',
    tone: 'destructive',
});

// Tone `destructive` from the availability side of the same payload: an
// instructor's booked time off, which is neither an error nor a risk.
const TIME_OFF = event({
    type: 'availability_segment',
    uuid: 'a-1',
    title: 'Niedostępność instruktora',
    subtitle: 'Wyjątek dla tego dnia',
    date: '2026-09-01',
    startTime: '16:00',
    endTime: '18:00',
    status: 'unavailable',
    statusLabel: 'Niedostępność lub urlop',
    tone: 'destructive',
});

const NEXT_WEEK_DRIVE = event({
    uuid: 'l-far',
    title: 'Ewa Zielińska',
    date: '2026-09-08',
    startTime: '08:00',
    endTime: '09:00',
});

describe('SchoolLessonsCalendarScreen', () => {
    beforeEach(() => {
        // Tuesday 1 September 2026, 10:00 on the Warsaw clock. Fixed, because
        // every claim under test is read off the clock.
        jest.useFakeTimers({
            now: new Date('2026-09-01T08:00:00Z'),
            doNotFake: ['nextTick', 'queueMicrotask', 'setImmediate'],
        });
        mockedFetch.mockImplementation(async (_school, dateFrom) =>
            dateFrom === '2026-08-31'
                ? { events: [NO_SHOW, CANCELLED, TIME_OFF, NEXT_DRIVE] }
                : { events: [NEXT_WEEK_DRIVE] },
        );
    });

    afterEach(() => {
        jest.useRealTimers();
    });

    it('counts only lessons that happen and never marks a cancelled one', async () => {
        renderWithProviders(<SchoolLessonsCalendarScreen />);

        const stats = within(await screen.findByTestId('screen-header-stats'));
        // The cancelled 14:00 today is earlier than the 08:00 tomorrow, so it
        // is what an unfiltered "next" would name.
        expect(stats.getByText('Jutro, 08:00')).toBeTruthy();
        expect(stats.queryByText('Dziś, 14:00')).toBeNull();
        // One drive of 90 minutes, not three drives of 210.
        expect(stats.getByText('1')).toBeTruthy();
        expect(stats.getByText('1,5 h')).toBeTruthy();

        // The cancellation is still listed: the counters are choosy, the list
        // is not, because "why is Tuesday empty" needs the row that answers it.
        expect(screen.getByText('Odwołana')).toBeTruthy();

        expect(
            screen.getAllByTestId('school-agenda-marker', HIDDEN),
        ).toHaveLength(1);
        expect(
            screen.getByLabelText(/Anna Nowak/).props.accessibilityLabel,
        ).toContain('Najbliższa');
        expect(
            screen.getByLabelText(/Jan Kowalski/).props.accessibilityLabel,
        ).not.toContain('Najbliższa');
    });

    it('keeps a no-show red and an instructor time off muted', async () => {
        renderWithProviders(<SchoolLessonsCalendarScreen />);

        const noShow = await screen.findByText('Nieobecność');
        expect(String(noShow.props.className)).toContain('text-destructive');
        expect(
            String(screen.getByText('Niedostępność lub urlop').props.className),
        ).toContain('text-muted-foreground');
    });

    it('drops the next-drive claim once another week is displayed', async () => {
        renderWithProviders(<SchoolLessonsCalendarScreen />);
        await screen.findByTestId('school-agenda-marker', HIDDEN);

        fireEvent.press(screen.getByLabelText('Następny tydzień'));

        expect(await screen.findByText('Ewa Zielińska')).toBeTruthy();
        // The query only ever returns the week on screen, so the first drive of
        // week +1 is not the next drive: the real one is still this week.
        expect(
            screen.queryAllByTestId('school-agenda-marker', HIDDEN),
        ).toHaveLength(0);
        expect(
            within(screen.getByTestId('screen-header-stats')).queryByText(
                '08.09, 08:00',
            ),
        ).toBeNull();
        expect(screen.getByText('Za tydzień')).toBeTruthy();

        fireEvent.press(screen.getByText('Wróć do bieżącego tygodnia'));

        expect(
            await screen.findByTestId('school-agenda-marker', HIDDEN),
        ).toBeTruthy();
    });

    it('keeps both onward screens reachable when the week fails to load', async () => {
        mockedFetch.mockRejectedValue(new Error('500'));

        renderWithProviders(<SchoolLessonsCalendarScreen />);

        expect(
            await screen.findByText('Nie udało się wczytać kalendarza.'),
        ).toBeTruthy();
        expect(screen.getByText('Lista jazd i rozliczenia')).toBeTruthy();
        expect(screen.getByText('Moja dostępność')).toBeTruthy();
    });
});
