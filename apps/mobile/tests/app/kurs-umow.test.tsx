import { Alert, ScrollView } from 'react-native';

import {
    fetchBookableSlots,
    reserveLesson,
    type BookableSlot,
    type BookableSlots,
} from '@/features/booking/api';
import { fireEvent, renderWithProviders, screen, waitFor } from '@/test';

import CourseBookingScreen from '../../app/(app)/kurs/[uuid]/umow';

// This screen absorbed `SlotDaySection`, so the behaviours that component
// carried without a test of its own are pinned here: the opening is a time and
// nothing else, and the vehicle rides in the accessibility label rather than on
// the tile, because it matters when confirming and not when scanning.
//
// The rest is the regression that made the redesign unshippable: the screen
// stopped being a ScrollView, so loading, failure and both empty reasons had a
// fixed height, and the empty state's own action was the bottom-most element on
// it. The worst case needs no small screen at all and is the last test here.
let mockParams: { uuid: string; przeloz?: string } = { uuid: 'course-1' };
const mockRouterPush = jest.fn();

jest.mock('expo-router', () => ({
    useLocalSearchParams: () => mockParams,
    Stack: { Screen: () => null },
    router: {
        push: (...args: unknown[]) => mockRouterPush(...args),
        back: jest.fn(),
    },
}));

jest.mock('@/features/booking/api', () => ({
    fetchBookableSlots: jest.fn(),
    reserveLesson: jest.fn(),
}));

const mockedFetchBookableSlots = fetchBookableSlots as jest.MockedFunction<
    typeof fetchBookableSlots
>;
const mockedReserveLesson = reserveLesson as jest.MockedFunction<
    typeof reserveLesson
>;

const slot = (
    uuid: string,
    startTime: string,
    endTime: string,
): BookableSlot => ({
    bookableSlotUuid: uuid,
    startTime,
    endTime,
    vehicleName: 'Toyota Yaris',
});

const payload = (overrides: Partial<BookableSlots> = {}): BookableSlots => ({
    durationMinutes: 90,
    durationPracticeUnits: 2,
    bookablePracticeUnits: 10,
    days: [],
    ...overrides,
});

const oneOpening = payload({
    days: [{ date: '2026-07-30', slots: [slot('slot-1', '09:00', '10:30')] }],
});

describe('CourseBookingScreen', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        mockParams = { uuid: 'course-1' };
    });

    it('offers an opening as a time, with the vehicle in the label only', async () => {
        mockedFetchBookableSlots.mockResolvedValue(oneOpening);

        renderWithProviders(<CourseBookingScreen />);

        expect(
            await screen.findByLabelText('09:00 do 10:30, Toyota Yaris'),
        ).toBeTruthy();
        expect(screen.queryByText('Toyota Yaris')).toBeNull();
    });

    it('states the opening the top of the list shows, not the earliest hour', async () => {
        // The header stat must not rank the days itself: it would name a time
        // the reader cannot find on the screen under it.
        mockedFetchBookableSlots.mockResolvedValue(
            payload({
                days: [
                    {
                        date: '2026-07-30',
                        slots: [slot('slot-1', '14:00', '15:30')],
                    },
                    {
                        date: '2026-07-31',
                        slots: [slot('slot-2', '08:00', '09:30')],
                    },
                ],
            }),
        );

        renderWithProviders(<CourseBookingScreen />);

        expect(await screen.findByText('30.07, 14:00')).toBeTruthy();
    });

    it('drops the meeting point when moving a lesson, which carries none', async () => {
        // `rescheduleLesson` posts the slot uuid alone, so the field would be a
        // question whose answer goes nowhere.
        mockParams = { uuid: 'course-1', przeloz: 'lesson-1' };
        mockedFetchBookableSlots.mockResolvedValue(oneOpening);

        renderWithProviders(<CourseBookingScreen />);

        await screen.findByLabelText('09:00 do 10:30, Toyota Yaris');
        expect(screen.queryByText('Miejsce zbiórki (opcjonalnie)')).toBeNull();
    });

    it('keeps a visible label on the meeting point when booking', async () => {
        mockedFetchBookableSlots.mockResolvedValue(oneOpening);

        renderWithProviders(<CourseBookingScreen />);

        expect(
            await screen.findByText('Miejsce zbiórki (opcjonalnie)'),
        ).toBeTruthy();
    });

    it('scrolls the empty window, so its action cannot fall off the bottom', async () => {
        mockedFetchBookableSlots.mockResolvedValue(payload());

        renderWithProviders(<CourseBookingScreen />);

        expect(await screen.findByText('Brak wolnych terminów')).toBeTruthy();
        expect(screen.getByText('Napisz do szkoły')).toBeTruthy();
        // The branch is a scroller, not a fixed-height View. The header and
        // this empty state together overflow a 320 dp-class screen, and any
        // screen once the system font scale is raised.
        expect(screen.UNSAFE_getByType(ScrollView)).toBeTruthy();
    });

    it('scrolls the too-few-hours state as well, and offers the same way out', async () => {
        mockedFetchBookableSlots.mockResolvedValue(
            payload({ durationPracticeUnits: 2, bookablePracticeUnits: 1.5 }),
        );

        renderWithProviders(<CourseBookingScreen />);

        expect(await screen.findByText('Za mało godzin w kursie')).toBeTruthy();
        expect(screen.getByText('Napisz do szkoły')).toBeTruthy();
        expect(screen.UNSAFE_getByType(ScrollView)).toBeTruthy();
    });

    it('sends the learner to the school chat from an empty window', async () => {
        mockedFetchBookableSlots.mockResolvedValue(payload());

        renderWithProviders(<CourseBookingScreen />);

        fireEvent.press(await screen.findByText('Napisz do szkoły'));

        await waitFor(() => {
            expect(mockRouterPush).toHaveBeenCalledWith(
                '/kurs/course-1/wiadomosci',
            );
        });
    });

    it('keeps the way out reachable when a lost race empties the window', async () => {
        // The concrete case that needs no small screen: the learner takes the
        // last opening, somebody else won the race, the refetch comes back with
        // nothing, and the failure and the empty state are on screen together.
        // A bar pinned to the bottom of that branch covered the only action it
        // offered, with nothing to scroll out from under it.
        mockedFetchBookableSlots
            .mockResolvedValueOnce(oneOpening)
            .mockResolvedValue(payload());
        mockedReserveLesson.mockRejectedValue(new Error('taken'));
        const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});

        renderWithProviders(<CourseBookingScreen />);

        fireEvent.press(
            await screen.findByLabelText('09:00 do 10:30, Toyota Yaris'),
        );
        const [, , buttons] = alert.mock.calls[0];
        buttons?.[1]?.onPress?.();

        expect(await screen.findByRole('alert')).toHaveTextContent(
            'Nie udało się zarezerwować jazdy. Spróbuj ponownie.',
        );
        expect(await screen.findByText('Napisz do szkoły')).toBeTruthy();
        expect(screen.UNSAFE_getByType(ScrollView)).toBeTruthy();

        alert.mockRestore();
    });
});
