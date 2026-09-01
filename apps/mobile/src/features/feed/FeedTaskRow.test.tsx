import { router } from 'expo-router';

import { render, screen, userEvent } from '@testing-library/react-native';

import { FeedTaskRow } from './FeedTaskRow';
import { type FeedTask } from './tasks';

jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));

const task = (overrides: Partial<FeedTask> = {}): FeedTask =>
    ({
        id: 'lesson-proposal',
        tone: 'warning',
        title: 'Szkoła proponuje termin jazdy',
        meta: 'czwartek, 3 września, 14:00 do 16:00',
        action: { label: 'Potwierdź', href: '/kurs/1' },
        settled: false,
        ...overrides,
    }) as FeedTask;

describe('FeedTaskRow', () => {
    it('names the task and its detail', () => {
        render(<FeedTaskRow task={task()} />);
        expect(screen.getByText('Szkoła proponuje termin jazdy')).toBeTruthy();
        expect(
            screen.getByText('czwartek, 3 września, 14:00 do 16:00'),
        ).toBeTruthy();
    });

    it('announces the task as one unit, so a screen reader does not read it twice', () => {
        render(<FeedTaskRow task={task()} />);
        expect(
            screen.getByLabelText(
                'Szkoła proponuje termin jazdy. czwartek, 3 września, 14:00 do 16:00',
            ),
        ).toBeTruthy();
    });

    it('opens the task by tapping the row, without a button of its own', async () => {
        render(<FeedTaskRow task={task()} />);
        // The action's label is the hint, not a visible control: a filled
        // button per row is the chrome this feed exists without.
        expect(screen.queryByText('Potwierdź')).toBeNull();

        await userEvent.press(
            screen.getByLabelText(
                'Szkoła proponuje termin jazdy. czwartek, 3 września, 14:00 do 16:00',
            ),
        );
        expect(router.push).toHaveBeenCalledWith('/kurs/1');
    });

    it('renders a task with no action at all', () => {
        render(
            <FeedTaskRow
                task={task({
                    title: 'Najbliższa jazda: jutro 14:00',
                    action: undefined,
                })}
            />,
        );
        expect(screen.getByText('Najbliższa jazda: jutro 14:00')).toBeTruthy();
    });

    it('carries the tone on a marker, not on the text', () => {
        // Colour is a signal, never the only carrier: the title says what the
        // task is, the stripe only ranks it.
        render(<FeedTaskRow task={task()} />);
        expect(
            screen.getByTestId('feed-task-tone', {
                includeHiddenElements: true,
            }),
        ).toBeTruthy();
    });
});
