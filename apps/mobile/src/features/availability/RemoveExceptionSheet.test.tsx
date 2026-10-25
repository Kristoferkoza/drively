import { fireEvent, renderWithProviders, screen, waitFor } from '@/test';

import { RemoveExceptionSheet } from './RemoveExceptionSheet';
import {
    deleteAvailabilityException,
    previewExceptionRemoval,
    type AvailabilityException,
} from './api';

jest.mock('./api', () => ({
    deleteAvailabilityException: jest.fn(),
    previewExceptionRemoval: jest.fn(),
}));

const mockedPreview = previewExceptionRemoval as jest.MockedFunction<
    typeof previewExceptionRemoval
>;
const mockedDelete = deleteAvailabilityException as jest.MockedFunction<
    typeof deleteAvailabilityException
>;

const EXTRA: AvailabilityException = {
    uuid: 'ex-1',
    date: '2026-11-03',
    from: '16:00',
    to: '18:00',
    isAvailable: true,
    note: '',
};

const render = (onRemoved = jest.fn()) =>
    renderWithProviders(
        <RemoveExceptionSheet
            schoolUuid="school-1"
            exception={EXTRA}
            exceptions={[EXTRA]}
            canManageLessons
            onClose={jest.fn()}
            onRemoved={onRemoved}
        />,
    );

describe('RemoveExceptionSheet', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        mockedDelete.mockResolvedValue(undefined);
    });

    it('names the lessons that block the removal and offers no way to confirm it', async () => {
        mockedPreview.mockResolvedValue({
            hasLessonConflicts: true,
            conflictingLessonsCount: 1,
            conflictingLessons: [
                {
                    uuid: 'lesson-1',
                    date: '2026-11-03',
                    from: '16:00',
                    to: '17:30',
                    studentName: 'Jan Kowalski',
                },
            ],
        });

        render();

        expect(
            await screen.findByText('Nie można usunąć terminu'),
        ).toBeTruthy();
        expect(
            screen.getByText('Te lekcje zależą od usuwanego wpisu: 1.'),
        ).toBeTruthy();
        expect(screen.getByText('Jan Kowalski')).toBeTruthy();
        expect(screen.queryByText('Usuń wpis')).toBeNull();
        expect(mockedPreview).toHaveBeenCalledWith('school-1', [EXTRA], 'ex-1');
    });

    it('removes the entry only after the warning-coloured confirmation', async () => {
        mockedPreview.mockResolvedValue({
            hasLessonConflicts: false,
            conflictingLessonsCount: 0,
            conflictingLessons: [],
        });
        const onRemoved = jest.fn();

        render(onRemoved);

        expect(
            await screen.findByText(
                'Nie znaleziono lekcji zależnych od tego wpisu.',
            ),
        ).toBeTruthy();
        expect(screen.getByText('Potwierdzić usunięcie?')).toBeTruthy();
        expect(mockedDelete).not.toHaveBeenCalled();

        fireEvent.press(screen.getByText('Usuń wpis'));

        await waitFor(() => expect(onRemoved).toHaveBeenCalled());
        expect(mockedDelete).toHaveBeenCalledWith('school-1', 'ex-1');
    });
});
