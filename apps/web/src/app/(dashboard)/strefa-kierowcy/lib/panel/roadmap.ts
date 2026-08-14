import type { MyCourse } from '@/app/(dashboard)/moje-kursy/lib/schemas';
import type { CourseReadiness } from '@/lib/course-readiness/schemas';

import { learnerJourneySteps } from '../../components/learner-journey/learnerJourneyStaticData';

/**
 * The whole road, with the learner's real position on it.
 *
 * The rule that matters: a status comes from `readiness`, never from the index
 * of the active step. The old checklist ticked PKK for everybody enrolled,
 * because it reasoned "you are past formalities, so formalities are done". A
 * learner who arrived with a profile already issued and one who never applied
 * looked identical. What the data does not say, this does not claim.
 */
export type RoadmapStatus =
    'DONE' | 'IN_PROGRESS' | 'WAITING_SCHOOL' | 'BLOCKED' | 'NOT_APPLICABLE';

export interface RoadmapRow {
    stepId: string;
    ordinal: string;
    title: string;
    stage: string;
    status: RoadmapStatus;
    /** Always a word, never colour alone. */
    statusLabel: string;
    /** One sentence, only when the step cannot start yet. */
    blockedReason: string;
}

const STATUS_LABELS: Record<RoadmapStatus, string> = {
    DONE: 'Zrobione',
    IN_PROGRESS: 'W toku',
    WAITING_SCHOOL: 'Czekasz na szkołę',
    BLOCKED: 'Nie możesz jeszcze zacząć',
    NOT_APPLICABLE: 'Nie dotyczy',
};

const isPartComplete = (part: { done: number; required: number }): boolean =>
    part.required > 0 && part.done >= part.required;

interface RoadmapInput {
    readiness: CourseReadiness | null;
    course: MyCourse | null;
}

const getFormalitiesStatus = (
    readiness: CourseReadiness | null,
): { status: RoadmapStatus; reason: string } => {
    if (!readiness) {
        return {
            status: 'BLOCKED',
            reason: 'Formalności prowadzi szkoła, więc zaczynają się razem z kursem.',
        };
    }

    const required = readiness.documents.filter(
        (document) => document.required,
    );
    if (required.length === 0) {
        return { status: 'IN_PROGRESS', reason: '' };
    }

    if (required.every((document) => document.status === 'ACCEPTED')) {
        return { status: 'DONE', reason: '' };
    }

    const waitsForSchool = required.some(
        (document) =>
            document.latestAttachment !== null && document.verifiedAt === null,
    );

    return {
        status: waitsForSchool ? 'WAITING_SCHOOL' : 'IN_PROGRESS',
        reason: '',
    };
};

const getTheoryStatus = (
    readiness: CourseReadiness | null,
    course: MyCourse | null,
): RoadmapStatus => {
    if (readiness?.manual.theoryPassedInWord) return 'DONE';
    if (readiness?.manual.theoryCompleted) return 'DONE';
    if (!course) return 'BLOCKED';
    if (isPartComplete(course.progress.theory)) return 'DONE';

    return course.progress.theory.done > 0 ? 'IN_PROGRESS' : 'BLOCKED';
};

const getPracticeStatus = (course: MyCourse | null): RoadmapStatus => {
    if (!course) return 'BLOCKED';
    if (isPartComplete(course.progress.practice)) return 'DONE';

    return course.progress.practice.done > 0 ? 'IN_PROGRESS' : 'BLOCKED';
};

const getExamStatus = (course: MyCourse | null): RoadmapStatus => {
    const stateExams = (course?.exams ?? []).filter(
        (exam) => exam.examKind === 'STATE',
    );

    if (
        stateExams.some(
            (exam) => exam.examType === 'PRACTICAL' && exam.status === 'PASSED',
        )
    ) {
        return 'DONE';
    }

    if (stateExams.length > 0) return 'IN_PROGRESS';

    return 'BLOCKED';
};

const getStepStatus = (
    stepId: string,
    { readiness, course }: RoadmapInput,
): { status: RoadmapStatus; reason: string } => {
    switch (stepId) {
        case 'goal':
            return course
                ? { status: 'DONE', reason: '' }
                : { status: 'IN_PROGRESS', reason: '' };
        case 'formalities':
            return getFormalitiesStatus(readiness);
        case 'school':
            return course
                ? { status: 'DONE', reason: '' }
                : {
                      status: 'IN_PROGRESS',
                      reason: 'Wybierz szkołę, żeby ruszyć z kursem.',
                  };
        case 'theory': {
            const status = getTheoryStatus(readiness, course);
            return {
                status,
                reason:
                    status === 'BLOCKED' && !course
                        ? 'Teoria zaczyna się po zapisie na kurs.'
                        : '',
            };
        }
        case 'practice': {
            const status = getPracticeStatus(course);
            return {
                status,
                reason:
                    status === 'BLOCKED'
                        ? 'Jazdy zaczynają się po zapisie na kurs i pierwszym terminie.'
                        : '',
            };
        }
        case 'exam': {
            const status = getExamStatus(course);
            return {
                status,
                reason:
                    status === 'BLOCKED'
                        ? 'Do egzaminu zapisuje szkoła, po zaliczeniu kursu.'
                        : '',
            };
        }
        case 'after-passing': {
            const status =
                getExamStatus(course) === 'DONE' ? 'DONE' : 'BLOCKED';
            return {
                status,
                reason:
                    status === 'BLOCKED'
                        ? 'Ten etap zaczyna się po zdanym egzaminie państwowym.'
                        : '',
            };
        }
        default:
            return { status: 'NOT_APPLICABLE', reason: '' };
    }
};

export const getDriverZoneRoadmap = (input: RoadmapInput): RoadmapRow[] =>
    learnerJourneySteps.map((step) => {
        const { status, reason } = getStepStatus(step.id, input);

        return {
            stepId: step.id,
            ordinal: step.order,
            title: step.title,
            stage: step.stage,
            status,
            // eslint-disable-next-line security/detect-object-injection -- status is the closed union above
            statusLabel: STATUS_LABELS[status],
            blockedReason: reason,
        };
    });
