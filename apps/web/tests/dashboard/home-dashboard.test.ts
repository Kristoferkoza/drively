import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import type { MyCourse } from '@/app/(dashboard)/moje-kursy/lib/schemas';
import { buildHomeDashboardData } from '@/app/(dashboard)/strona-glowna/lib/dashboard';
import { myCourseRoutes, searchRoutes, theoryRoutes } from '@/lib/routes';

// Lokalny, strukturalny odpowiednik `TheorySummary` (jego moduł ciagnie
// server-only `@/server`, niedostepne w izolowanym tsconfig.test.json).
interface TheorySummary {
    licenseCategory?: string;
    totalQuestions: number;
    answeredQuestions: number;
    accuracy: number;
    mistakesCount: number;
    examAttemptsCount: number;
    bestExamScore: number | null;
    lastExamScore: number | null;
}

const makeNextLesson = (
    overrides: Partial<NonNullable<MyCourse['nextLesson']>> = {},
): NonNullable<MyCourse['nextLesson']> => ({
    uuid: '00000000-0000-0000-0000-000000000001',
    status: 'scheduled',
    date: new Date('2026-07-10'),
    startTime: '10:00:00',
    endTime: '11:00:00',
    studentName: 'Jan Kowalski',
    studentPhone: '',
    instructorName: 'Adam Nowak',
    vehicleName: 'Toyota Yaris · WI 10001',
    vehicleUnavailable: false,
    category: 'B',
    schoolUuid: '00000000-0000-0000-0000-000000000002',
    schoolName: 'OSK Test',
    sourceType: 'course_enrollment',
    serviceName: '',
    practiceUnits: 1,
    topic: 'CITY_TRAFFIC',
    topicLabel: 'Miasto',
    startLocation: '',
    startLocationNote: '',
    cancellationReason: '',
    completionNote: '',
    completedByName: '',
    noShowNote: '',
    noShowMarkedByName: '',
    canComplete: false,
    canMarkNoShow: false,
    canReschedule: false,
    canCancel: false,
    requiresStudentConfirmation: false,
    canAcceptProposal: false,
    canDeclineProposal: false,
    ...overrides,
});

const makeCourse = (overrides: Partial<MyCourse> = {}): MyCourse => ({
    uuid: '00000000-0000-0000-0000-000000000010',
    category: 'B',
    courseOfferUuid: null,
    status: 'ACTIVE',
    closedAt: null,
    closureReason: '',
    closureReasonLabel: '',
    closureNote: '',
    school: {
        uuid: '00000000-0000-0000-0000-000000000011',
        name: 'OSK Testowa',
        city: 'Warszawa',
    },
    instructor: {
        name: 'Adam Nowak',
        assigned: true,
        preferred: { uuid: null, name: '', selected: false },
        assignmentNote: '',
    },
    startedAt: new Date('2026-01-01'),
    lastLessonAt: null,
    nextLessonAt: null,
    nextLesson: null,
    selectedServiceAddons: [],
    totalPrice: 3000,
    progress: {
        theory: { done: 0, required: 30 },
        firstAid: { done: 0, required: 1 },
        practice: { done: 3, required: 30 },
    },
    payment: null,
    exams: [],
    review: null,
    instructorAssignmentProposals: [],
    ...overrides,
});

const makeTheorySummary = (
    overrides: Partial<TheorySummary> = {},
): TheorySummary => ({
    totalQuestions: 0,
    answeredQuestions: 0,
    accuracy: 0,
    mistakesCount: 0,
    examAttemptsCount: 0,
    bestExamScore: null,
    lastExamScore: null,
    ...overrides,
});

describe('findPrimaryCourse (via buildHomeDashboardData)', () => {
    it('picks the active course with the nearest upcoming lesson out of several', () => {
        const far = makeCourse({
            uuid: 'course-far',
            category: 'A',
            nextLesson: makeNextLesson({ date: new Date('2026-08-01') }),
        });
        const near = makeCourse({
            uuid: 'course-near',
            category: 'B',
            nextLesson: makeNextLesson({ date: new Date('2026-07-05') }),
        });
        const noLesson = makeCourse({
            uuid: 'course-no-lesson',
            category: 'C',
        });

        const data = buildHomeDashboardData({
            courses: [far, near, noLesson],
            theorySummary: makeTheorySummary(),
        });

        assert.equal(
            data.driving.actionHref,
            myCourseRoutes.details.format({ courseUuid: 'course-near' }),
        );
    });

    it('skips inactive courses when picking the nearest lesson', () => {
        const suspendedNear = makeCourse({
            uuid: 'course-suspended',
            status: 'SUSPENDED',
            nextLesson: makeNextLesson({ date: new Date('2026-07-03') }),
        });
        const activeLater = makeCourse({
            uuid: 'course-active-later',
            status: 'ACTIVE',
            nextLesson: makeNextLesson({ date: new Date('2026-07-20') }),
        });

        const data = buildHomeDashboardData({
            courses: [suspendedNear, activeLater],
            theorySummary: makeTheorySummary(),
        });

        assert.equal(
            data.driving.actionHref,
            myCourseRoutes.details.format({
                courseUuid: 'course-active-later',
            }),
        );
    });

    it('falls back to the first active course when none has an upcoming lesson', () => {
        const activeOne = makeCourse({
            uuid: 'course-active-one',
            status: 'ACTIVE',
        });
        const activeTwo = makeCourse({
            uuid: 'course-active-two',
            status: 'ACTIVE',
        });

        const data = buildHomeDashboardData({
            courses: [activeOne, activeTwo],
            theorySummary: makeTheorySummary(),
        });

        assert.equal(
            data.driving.actionHref,
            myCourseRoutes.details.format({ courseUuid: 'course-active-one' }),
        );
    });

    it('falls back to the first course when none is active', () => {
        const inactiveOne = makeCourse({
            uuid: 'course-inactive-one',
            status: 'INACTIVE',
        });
        const suspendedTwo = makeCourse({
            uuid: 'course-suspended-two',
            status: 'SUSPENDED',
        });

        const data = buildHomeDashboardData({
            courses: [inactiveOne, suspendedTwo],
            theorySummary: makeTheorySummary(),
        });

        assert.equal(
            data.driving.actionHref,
            myCourseRoutes.details.format({
                courseUuid: 'course-inactive-one',
            }),
        );
    });

    it('returns a driving section without a course for an empty course list', () => {
        const data = buildHomeDashboardData({
            courses: [],
            theorySummary: makeTheorySummary(),
        });

        assert.deepEqual(data.driving, {
            courseTitle: null,
            schoolName: null,
            hoursCompleted: 0,
            totalHours: 0,
            nextLessonLabel: null,
            actionHref: searchRoutes.categoryPicker.format(),
            actionLabel: 'Znajdź kurs',
        });
    });
});

describe('progressSummary (via buildHomeDashboardData)', () => {
    it('starts with "Najbliższa jazda: " when the primary course has an upcoming lesson', () => {
        const course = makeCourse({
            nextLesson: makeNextLesson({ date: new Date('2026-07-10') }),
        });

        const data = buildHomeDashboardData({
            courses: [course],
            theorySummary: makeTheorySummary(),
        });

        assert.ok(data.progressSummary.startsWith('Najbliższa jazda: '));
    });

    it('primary course without a lesson and with required hours - exact format', () => {
        const course = makeCourse({
            category: 'B',
            courseLabel: undefined,
            nextLesson: null,
            progress: {
                theory: { done: 0, required: 30 },
                firstAid: { done: 0, required: 1 },
                practice: { done: 3, required: 30 },
            },
        });

        const data = buildHomeDashboardData({
            courses: [course],
            theorySummary: makeTheorySummary(),
        });

        assert.equal(
            data.progressSummary,
            'Kurs Kat. B: 3/30 godzin praktyki.',
        );
    });

    it('active course without required practice hours (required=0)', () => {
        const course = makeCourse({
            category: 'AM',
            courseLabel: undefined,
            nextLesson: null,
            progress: {
                theory: { done: 0, required: 0 },
                firstAid: { done: 0, required: 0 },
                practice: { done: 0, required: 0 },
            },
        });

        const data = buildHomeDashboardData({
            courses: [course],
            theorySummary: makeTheorySummary(),
        });

        assert.equal(data.progressSummary, 'Masz aktywny kurs Kat. AM.');
    });

    it('no course but answered theory questions', () => {
        const data = buildHomeDashboardData({
            courses: [],
            theorySummary: makeTheorySummary({ answeredQuestions: 42 }),
        });

        assert.equal(
            data.progressSummary,
            'Masz 42 rozwiązane pytania teorii.',
        );
    });

    it('inflects the answered-question count', () => {
        const summaryFor = (answeredQuestions: number) =>
            buildHomeDashboardData({
                courses: [],
                theorySummary: makeTheorySummary({ answeredQuestions }),
            }).progressSummary;

        assert.equal(summaryFor(1), 'Masz 1 rozwiązane pytanie teorii.');
        assert.equal(summaryFor(3), 'Masz 3 rozwiązane pytania teorii.');
        assert.equal(summaryFor(13), 'Masz 13 rozwiązanych pytań teorii.');
    });

    it('no course and no theory - getting-started message', () => {
        const data = buildHomeDashboardData({
            courses: [],
            theorySummary: makeTheorySummary(),
        });

        assert.equal(
            data.progressSummary,
            'Zacznij od wyboru kursu albo pierwszej sesji teorii.',
        );
    });
});

// Uwaga: przypadek "pusta lista -> sekcja jazd bez kursu" jest juz pokryty w
// bloku findPrimaryCourse (ten sam deepEqual), wiec tu tylko wariant z kursem.
describe('driving (HomeDrivingProgress) (via buildHomeDashboardData)', () => {
    it('fills in hours, school and the "Zobacz kurs" action when there is a primary course', () => {
        const course = makeCourse({
            uuid: 'course-driving',
            category: 'B',
            courseLabel: 'Weekendowy',
            school: {
                uuid: '00000000-0000-0000-0000-000000000099',
                name: 'Super OSK',
                city: 'Krakow',
            },
            progress: {
                theory: { done: 0, required: 30 },
                firstAid: { done: 0, required: 1 },
                practice: { done: 12, required: 30 },
            },
        });

        const data = buildHomeDashboardData({
            courses: [course],
            theorySummary: makeTheorySummary(),
        });

        assert.equal(data.driving.courseTitle, 'Kat. B - Weekendowy');
        assert.equal(data.driving.schoolName, 'Super OSK');
        assert.equal(data.driving.hoursCompleted, 12);
        assert.equal(data.driving.totalHours, 30);
        assert.equal(data.driving.actionLabel, 'Zobacz kurs');
        assert.equal(
            data.driving.actionHref,
            myCourseRoutes.details.format({ courseUuid: 'course-driving' }),
        );
    });
});

describe('getTheoryDescription (via buildHomeDashboardData quickActions)', () => {
    const getTheoryAction = (data: ReturnType<typeof buildHomeDashboardData>) =>
        data.quickActions.find((action) => action.label === 'Ucz się teorii');

    it('no questions (totalQuestions<=0) - "Dashboard teorii"', () => {
        const data = buildHomeDashboardData({
            courses: [],
            theorySummary: makeTheorySummary({ totalQuestions: 0 }),
        });

        assert.equal(getTheoryAction(data)?.description, 'Dashboard teorii');
    });

    it('percentage of answered questions computed by calculatePercent', () => {
        const data = buildHomeDashboardData({
            courses: [],
            theorySummary: makeTheorySummary({
                totalQuestions: 200,
                answeredQuestions: 50,
            }),
        });

        assert.equal(
            getTheoryAction(data)?.description,
            '25% pytań rozwiązanych',
        );
    });
});

describe('quickActions (via buildHomeDashboardData)', () => {
    it('without a course: the course action is "Znajdź kurs" with the category-picking description', () => {
        const data = buildHomeDashboardData({
            courses: [],
            theorySummary: makeTheorySummary(),
        });

        const courseAction = data.quickActions[1];
        assert.equal(courseAction.label, 'Znajdź kurs');
        assert.equal(courseAction.description, 'Wybierz kategorię i szkołę');
        assert.equal(courseAction.href, searchRoutes.categoryPicker.format());
    });

    it('with a course and an upcoming lesson: "Moje kursy" / "Sprawdź najbliższą jazdę"', () => {
        const course = makeCourse({
            uuid: 'course-quick',
            nextLesson: makeNextLesson({ date: new Date('2026-07-15') }),
        });

        const data = buildHomeDashboardData({
            courses: [course],
            theorySummary: makeTheorySummary(),
        });

        const courseAction = data.quickActions[1];
        assert.equal(courseAction.label, 'Moje kursy');
        assert.equal(courseAction.description, 'Sprawdź najbliższą jazdę');
        assert.equal(
            courseAction.href,
            myCourseRoutes.details.format({ courseUuid: 'course-quick' }),
        );
    });

    it('exam history: attempt count with the correct Polish plural form (few)', () => {
        const data = buildHomeDashboardData({
            courses: [],
            theorySummary: makeTheorySummary({ examAttemptsCount: 3 }),
        });

        const examAction = data.quickActions[2];
        assert.equal(examAction.label, 'Historia egzaminów');
        assert.equal(examAction.description, '3 próby w historii');
        assert.equal(examAction.href, theoryRoutes.examHistory.format());
    });

    it('exam history: "many" plural form for 0 attempts and the encouragement text', () => {
        const data = buildHomeDashboardData({
            courses: [],
            theorySummary: makeTheorySummary({ examAttemptsCount: 0 }),
        });

        const examAction = data.quickActions[2];
        assert.equal(examAction.description, 'Rozwiąż pierwszy egzamin');
    });

    it('exam history: "one" plural form for 1 attempt', () => {
        const data = buildHomeDashboardData({
            courses: [],
            theorySummary: makeTheorySummary({ examAttemptsCount: 1 }),
        });

        const examAction = data.quickActions[2];
        assert.equal(examAction.description, '1 próba w historii');
    });

    it('returns exactly 3 actions in the right order', () => {
        const data = buildHomeDashboardData({
            courses: [],
            theorySummary: makeTheorySummary(),
        });

        assert.equal(data.quickActions.length, 3);
        assert.deepEqual(
            data.quickActions.map((action) => action.label),
            ['Ucz się teorii', 'Znajdź kurs', 'Historia egzaminów'],
        );
    });
});

describe('theory (via buildHomeDashboardData)', () => {
    it('carries theorySummary fields over unchanged', () => {
        const data = buildHomeDashboardData({
            courses: [],
            theorySummary: makeTheorySummary({
                answeredQuestions: 10,
                totalQuestions: 40,
                accuracy: 75,
                mistakesCount: 2,
            }),
        });

        assert.deepEqual(data.theory, {
            questionsCompleted: 10,
            totalQuestions: 40,
            accuracy: 75,
            mistakesCount: 2,
        });
    });
});
