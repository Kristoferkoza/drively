import { type SchoolLesson } from './api';
import { getLessonOutcome } from './lessonOutcome';

const lesson = (overrides: Partial<SchoolLesson>): SchoolLesson => ({
    uuid: 'lesson-1',
    status: 'scheduled',
    date: '2026-07-30',
    startTime: '09:00:00',
    endTime: '10:30:00',
    studentName: 'Lena Kursantka',
    studentEmail: 'lena@example.com',
    studentPhone: '600 100 200',
    instructorName: 'Adam Instruktor',
    vehicleName: 'Toyota Yaris',
    category: 'B',
    topicLabel: 'Praktyka ogólna',
    practiceUnits: 2,
    startLocation: 'Plac manewrowy',
    startLocationNote: '',
    sourceType: 'course_enrollment',
    serviceName: '',
    cancellationReason: '',
    completionNote: '',
    completedByName: '',
    completedAt: null,
    noShowNote: '',
    noShowMarkedByName: '',
    noShowMarkedAt: null,
    canComplete: false,
    canMarkNoShow: false,
    ...overrides,
});

describe('getLessonOutcome', () => {
    it('says nothing about a lesson that is still open', () => {
        expect(getLessonOutcome(lesson({ status: 'scheduled' }))).toBeNull();
        expect(getLessonOutcome(lesson({ status: 'proposed' }))).toBeNull();
    });

    it('reads a completed lesson from its own fields', () => {
        const outcome = getLessonOutcome(
            lesson({
                status: 'completed',
                completedByName: 'Adam Instruktor',
                completedAt: '2026-07-30T10:35:00+02:00',
                completionNote: 'Ruszanie pod górę do powtórki.',
            }),
        );

        expect(outcome?.title).toBe('Jazda zakończona');
        expect(outcome?.byLine).toBe('Adam Instruktor, 30.07.2026, 10:35');
        expect(outcome?.note).toBe('Ruszanie pod górę do powtórki.');
    });

    it('does not mix the no-show trace with the completion one', () => {
        // Both statuses carry a note and a by-line, in different fields; reading
        // the wrong pair would attribute a no-show to whoever completed some
        // other lesson.
        const outcome = getLessonOutcome(
            lesson({
                status: 'no_show',
                noShowMarkedByName: 'Adam Instruktor',
                noShowMarkedAt: '2026-07-30T09:20:00+02:00',
                noShowNote: 'Kursant nie odbierał telefonu.',
            }),
        );

        expect(outcome?.title).toBe('Nieobecność kursanta');
        expect(outcome?.note).toBe('Kursant nie odbierał telefonu.');
    });

    it('leaves the by-line empty when the payload has no author', () => {
        // Cancellation records the reason but no cancelled_by/cancelled_at, so
        // an invented author would be a guess.
        const outcome = getLessonOutcome(
            lesson({
                status: 'cancelled',
                cancellationReason: 'Awaria pojazdu.',
            }),
        );

        expect(outcome?.byLine).toBe('');
        expect(outcome?.note).toBe('Awaria pojazdu.');
    });

    it('explains an expired proposal, which carries no note at all', () => {
        const outcome = getLessonOutcome(lesson({ status: 'expired' }));

        expect(outcome?.title).toBe('Propozycja wygasła');
        expect(outcome?.note).toMatch(/nie potwierdził/);
    });
});
