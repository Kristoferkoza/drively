import { type ReactNode } from 'react';
import { Alert } from 'react-native';

import { within } from '@testing-library/react-native';

import {
    commitSlots,
    previewSlots,
    type ProposedDay,
    type SlotPreview,
} from '@/features/slots/api';
import { fireEvent, renderWithProviders, screen, waitFor } from '@/test';

import SchoolSlotsScreen from '../../app/(app)/szkola/sloty';

/**
 * This screen absorbed `SlotDayPicker`, so the behaviours that component
 * carried without a test of its own are pinned here: an opening is a toggle
 * that announces whether it is ticked, and a day that proposed nothing repeats
 * the backend's own sentence instead of vanishing.
 *
 * The rest is what the rebuild put at the top of the screen. The header now
 * states a count, and a count is a claim: it has to agree with the three Polish
 * plural forms, and it has to describe the ticks rather than the payload, or a
 * week whose four remaining days were never available reads as four days the
 * instructor missed.
 */
jest.mock('expo-router', () => ({
    Stack: { Screen: () => null },
    router: { back: jest.fn() },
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

jest.mock('@/features/slots/api', () => ({
    previewSlots: jest.fn(),
    commitSlots: jest.fn(),
}));

const mockedPreviewSlots = previewSlots as jest.MockedFunction<
    typeof previewSlots
>;
const mockedCommitSlots = commitSlots as jest.MockedFunction<
    typeof commitSlots
>;

const slot = (startTime: string, endTime: string) => ({
    startTime,
    endTime,
    durationMinutes: 90,
});

const day = (
    date: string,
    slots: ReturnType<typeof slot>[],
    diagnostics: ProposedDay['diagnostics'] = { message: '', warnings: [] },
): ProposedDay => ({ date, slots, diagnostics });

const preview = (
    days: ProposedDay[],
    overrides: Partial<SlotPreview> = {},
): SlotPreview => ({
    preferredDurationMinutes: 90,
    existingSlotUuidsToDelete: [],
    days,
    ...overrides,
});

const FIVE_OPENINGS = preview([
    day('2026-09-01', [
        slot('08:00', '09:30'),
        slot('10:00', '11:30'),
        slot('12:00', '13:30'),
        slot('14:00', '15:30'),
        slot('16:00', '17:30'),
    ]),
]);

describe('SchoolSlotsScreen', () => {
    it('says one, in the singular, everywhere it names the number', async () => {
        mockedPreviewSlots.mockResolvedValue(
            preview([day('2026-09-01', [slot('08:00', '09:30')])]),
        );
        const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});

        renderWithProviders(<SchoolSlotsScreen />);

        expect(await screen.findByText('1 zaznaczony termin')).toBeTruthy();

        fireEvent.press(screen.getByText('Wystaw 1 termin'));

        const [, message] = alert.mock.calls[0];
        expect(message).toContain('1 wolny termin stanie się widoczny');
        expect(message).toContain('będzie można go od razu rezerwować');

        alert.mockRestore();
    });

    it('follows the count down from the many form into the few form', async () => {
        mockedPreviewSlots.mockResolvedValue(FIVE_OPENINGS);
        const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});

        renderWithProviders(<SchoolSlotsScreen />);

        expect(await screen.findByText('5 zaznaczonych terminów')).toBeTruthy();
        expect(screen.getByText('Wystaw 5 terminów')).toBeTruthy();

        fireEvent.press(screen.getByLabelText('16:00 do 17:30'));
        fireEvent.press(screen.getByLabelText('14:00 do 15:30'));
        fireEvent.press(screen.getByLabelText('12:00 do 13:30'));

        expect(screen.getByText('2 zaznaczone terminy')).toBeTruthy();
        expect(screen.getByText('Wystaw 2 terminy')).toBeTruthy();

        fireEvent.press(screen.getByText('Wystaw 2 terminy'));

        const [, message] = alert.mock.calls[0];
        expect(message).toContain('2 wolne terminy staną się widoczne');
        expect(message).toContain('będzie można je od razu rezerwować');

        alert.mockRestore();
    });

    it('announces an opening as a checkbox that unticks on a tap', async () => {
        mockedPreviewSlots.mockResolvedValue(FIVE_OPENINGS);

        renderWithProviders(<SchoolSlotsScreen />);

        const opening = await screen.findByLabelText('08:00 do 09:30');
        expect(opening.props.accessibilityState).toEqual(
            expect.objectContaining({ checked: true }),
        );

        fireEvent.press(opening);

        expect(
            screen.getByLabelText('08:00 do 09:30').props.accessibilityState,
        ).toEqual(expect.objectContaining({ checked: false }));
    });

    it('repeats the reason for an empty day and leaves it out of the count', async () => {
        // The header must not count a day the backend never offered anything
        // on: "2" here would read as a day the instructor forgot to publish.
        mockedPreviewSlots.mockResolvedValue(
            preview([
                day('2026-09-01', [], {
                    message: '',
                    warnings: [
                        {
                            code: 'blocked',
                            message: 'Cały dzień jest zablokowany.',
                        },
                    ],
                }),
                day('2026-09-02', [slot('08:00', '09:30')]),
            ]),
        );

        renderWithProviders(<SchoolSlotsScreen />);

        expect(
            await screen.findByText('Cały dzień jest zablokowany.'),
        ).toBeTruthy();

        const stats = within(screen.getByTestId('screen-header-stats'));
        expect(stats.getByText('1')).toBeTruthy();
        expect(stats.getByText('02.09.2026, 08:00')).toBeTruthy();
    });

    it('stops naming a day once its last opening is unticked', async () => {
        mockedPreviewSlots.mockResolvedValue(
            preview([
                day('2026-09-01', [slot('08:00', '09:30')]),
                day('2026-09-02', [slot('09:00', '10:30')]),
            ]),
        );

        renderWithProviders(<SchoolSlotsScreen />);

        fireEvent.press(await screen.findByLabelText('08:00 do 09:30'));

        const stats = within(screen.getByTestId('screen-header-stats'));
        expect(stats.getByText('1')).toBeTruthy();
        // The first ticked opening moved to the next day, so the header names
        // it instead of an hour that will not be published.
        expect(stats.getByText('02.09.2026, 09:00')).toBeTruthy();
    });

    it('publishes what is ticked, with the deletions the preview named', async () => {
        mockedPreviewSlots.mockResolvedValue(
            preview(
                [
                    day('2026-09-01', [
                        slot('08:00', '09:30'),
                        slot('10:00', '11:30'),
                    ]),
                ],
                { existingSlotUuidsToDelete: ['slot-old'] },
            ),
        );
        mockedCommitSlots.mockResolvedValue(undefined);
        const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});

        renderWithProviders(<SchoolSlotsScreen />);

        fireEvent.press(await screen.findByLabelText('10:00 do 11:30'));
        fireEvent.press(screen.getByText('Wystaw 1 termin'));

        const [, , buttons] = alert.mock.calls[0];
        buttons?.[1]?.onPress?.();

        await waitFor(() => {
            expect(mockedCommitSlots).toHaveBeenCalledWith(
                'school-1',
                [
                    {
                        date: '2026-09-01',
                        startTime: '08:00',
                        endTime: '09:30',
                        durationMinutes: 90,
                    },
                ],
                ['slot-old'],
            );
        });

        alert.mockRestore();
    });

    it('asks for the chosen length and never replaces existing free slots', async () => {
        mockedPreviewSlots.mockResolvedValue(FIVE_OPENINGS);

        renderWithProviders(<SchoolSlotsScreen />);

        fireEvent.press(await screen.findByLabelText('60 min'));

        await waitFor(() => {
            expect(mockedPreviewSlots).toHaveBeenLastCalledWith(
                'school-1',
                expect.objectContaining({
                    preferredDurationMinutes: 60,
                    replaceExistingFreeSlots: false,
                }),
            );
        });
    });

    it('offers a retry when the proposal cannot be prepared', async () => {
        mockedPreviewSlots.mockRejectedValue(new Error('500'));

        renderWithProviders(<SchoolSlotsScreen />);

        expect(
            await screen.findByText(
                'Nie udało się przygotować propozycji terminów.',
            ),
        ).toBeTruthy();
        expect(screen.getByText('Spróbuj ponownie')).toBeTruthy();
        // Nothing is claimed at the top when nothing was proposed.
        expect(screen.getByText('Wolne terminy')).toBeTruthy();
        expect(screen.queryByTestId('screen-header-stats')).toBeNull();
    });

    it('explains an empty range instead of offering an empty publish', async () => {
        mockedPreviewSlots.mockResolvedValue(preview([day('2026-09-01', [])]));

        renderWithProviders(<SchoolSlotsScreen />);

        expect(await screen.findByText('Brak wolnych godzin')).toBeTruthy();
        expect(screen.queryByText('Wystaw terminy')).toBeNull();
    });
});
