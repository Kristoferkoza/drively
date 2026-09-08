import { ApiError } from '@/lib/api/client';
import { fireEvent, renderWithProviders, screen, waitFor } from '@/test';

import { OfficeTaskForm } from './OfficeTaskForm';
import { createOfficeTask, type OfficeTaskList } from './officeTasks';

/**
 * QA-MOBILE-017: the phone could read and tick office tasks, never write one.
 * These tests cover the write path this card adds.
 */
jest.mock('./officeTasks', () => ({
    createOfficeTask: jest.fn(),
}));

const mockedCreate = createOfficeTask as jest.MockedFunction<
    typeof createOfficeTask
>;

const TITLE_PLACEHOLDER = 'Np. Zamówić duplikat zaświadczenia';

const EMPTY_LIST: OfficeTaskList = { tasks: [], openCount: 0, overdueCount: 0 };

describe('OfficeTaskForm', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    it('refuses to submit a task with no title', () => {
        renderWithProviders(<OfficeTaskForm schoolUuid="s-1" />);

        fireEvent.press(screen.getByText('Zapisz zadanie'));

        expect(screen.getByText('Zadanie musi mieć tytuł.')).toBeTruthy();
        expect(mockedCreate).not.toHaveBeenCalled();
    });

    it('sends the trimmed title and note, then clears the draft', async () => {
        mockedCreate.mockResolvedValue({ ...EMPTY_LIST, openCount: 1 });
        renderWithProviders(<OfficeTaskForm schoolUuid="s-1" />);

        fireEvent.changeText(
            screen.getByPlaceholderText(TITLE_PLACEHOLDER),
            '  Zamówić duplikat zaświadczenia  ',
        );
        fireEvent.changeText(
            screen.getByPlaceholderText('Szczegóły'),
            '  Kursantka czeka na telefon  ',
        );
        fireEvent.press(screen.getByText('Zapisz zadanie'));

        await waitFor(() =>
            expect(mockedCreate).toHaveBeenCalledWith('s-1', {
                title: 'Zamówić duplikat zaświadczenia',
                note: 'Kursantka czeka na telefon',
                dueOn: null,
                // QA-44: an office with one branch is never asked, so the
                // form sends null and the backend files the task itself.
                branchUuid: null,
            }),
        );
        await waitFor(() =>
            expect(
                screen.getByPlaceholderText(TITLE_PLACEHOLDER).props.value,
            ).toBe(''),
        );
    });

    it('shows the backend message and keeps the draft when the request fails', async () => {
        mockedCreate.mockRejectedValue(
            new ApiError(400, 'Notatka jest za długa.', {
                note: ['Notatka jest za długa.'],
            }),
        );
        renderWithProviders(<OfficeTaskForm schoolUuid="s-1" />);

        fireEvent.changeText(
            screen.getByPlaceholderText(TITLE_PLACEHOLDER),
            'Zamówić duplikat zaświadczenia',
        );
        fireEvent.press(screen.getByText('Zapisz zadanie'));

        expect(await screen.findByText('Notatka jest za długa.')).toBeTruthy();
        expect(screen.getByPlaceholderText(TITLE_PLACEHOLDER).props.value).toBe(
            'Zamówić duplikat zaświadczenia',
        );
    });
});
