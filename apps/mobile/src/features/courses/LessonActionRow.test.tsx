import { Alert } from 'react-native';

import { fireEvent, renderWithProviders, screen } from '@/test';

import { LessonActionRow } from './LessonActionRow';
import { type CourseLesson } from './api';

jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));

const LESSON: CourseLesson = {
    type: 'lesson',
    uuid: 'lesson-1',
    date: '2026-10-05',
    startTime: '18:00',
    endTime: '19:30',
    title: 'Twoja jazda',
    subtitle: 'Adam Instruktor',
    status: 'scheduled',
    statusLabel: 'Zaplanowana',
    tone: 'primary',
    note: '',
    instructorName: 'Adam Instruktor',
    proposalActionable: false,
    canReschedule: true,
    canCancel: true,
    cancellationCost: 'free',
    // 18:00 in Warsaw, a day before the start.
    freeChangeDeadlineAt: '2026-10-04T16:00:00Z',
};

const render = (lesson: CourseLesson) =>
    renderWithProviders(
        <LessonActionRow
            courseUuid="course-1"
            lesson={lesson}
            onError={jest.fn()}
        />,
    );

describe('LessonActionRow', () => {
    it("names the lesson's free change deadline as a date and time", () => {
        render(LESSON);

        expect(
            screen.getByText(
                'Bez utraty godzin możesz odwołać lub przełożyć jazdę do 04.10.2026, 18:00.',
            ),
        ).toBeTruthy();
    });

    it('says when the free change ended once only cancelling is left', () => {
        const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
        render({
            ...LESSON,
            canReschedule: false,
            cancellationCost: 'hours_forfeited',
        });

        expect(
            screen.getByText(
                'Termin bez utraty godzin minął 04.10.2026, 18:00. Teraz zostaje odwołanie albo kontakt ze szkołą.',
            ),
        ).toBeTruthy();
        expect(screen.queryByText('Przełóż')).toBeNull();

        fireEvent.press(screen.getByText('Odwołaj'));
        expect(alert.mock.calls[0]?.[1]).toBe(
            'Termin bez utraty godzin minął 04.10.2026, 18:00, więc godziny praktyki przepadną zgodnie z polityką szkoły.',
        );
        alert.mockRestore();
    });
});
