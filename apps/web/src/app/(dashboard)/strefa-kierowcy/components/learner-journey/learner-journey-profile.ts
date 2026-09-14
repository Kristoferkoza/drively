import { learnerJourneySteps } from './learner-journey-static-data';
import type { LearnerJourneyStepStatus } from './learner-journey-types';

// Where the learner is, read from their course rather than a form. A declared
// stage goes stale the moment somebody passes an exam, and an empty form looked
// the same as a learner between two lessons.
export interface LearnerJourneyCourseFacts {
    theory: { done: number; required: number };
    practice: { done: number; required: number };
    exams: {
        examKind: 'INTERNAL' | 'STATE';
        examType: 'THEORY' | 'PRACTICAL';
        status: 'SCHEDULED' | 'PASSED' | 'FAILED' | 'CANCELLED';
    }[];
}

const isComplete = (part: { done: number; required: number }): boolean =>
    part.required > 0 && part.done >= part.required;

// Read from the end of the plan backwards, so the furthest fact wins: a passed
// state practical exam outranks a practice counter nobody closed, and a
// scheduled or failed state exam puts the learner at the exam.
export const getLearnerJourneyActiveStepId = (
    facts: LearnerJourneyCourseFacts | null,
): string => {
    if (!facts) return 'goal';

    const stateExams = facts.exams.filter((exam) => exam.examKind === 'STATE');

    if (
        stateExams.some(
            (exam) => exam.examType === 'PRACTICAL' && exam.status === 'PASSED',
        )
    ) {
        return 'after-passing';
    }

    if (
        stateExams.some(
            (exam) => exam.status === 'SCHEDULED' || exam.status === 'FAILED',
        )
    ) {
        return 'exam';
    }

    if (isComplete(facts.theory) && isComplete(facts.practice)) {
        return 'exam';
    }

    if (facts.practice.done > 0 || isComplete(facts.theory)) {
        return 'practice';
    }

    return 'theory';
};

export const getLearnerJourneyStepStatus = (
    stepId: string,
    /** Null when nobody is signed in: a guest sees every step as upcoming, an unwalked route. */
    activeStepId: string | null,
): LearnerJourneyStepStatus => {
    const activeStepIndex = learnerJourneySteps.findIndex(
        (step) => step.id === activeStepId,
    );
    const stepIndex = learnerJourneySteps.findIndex(
        (step) => step.id === stepId,
    );

    if (activeStepIndex === -1 || stepIndex === -1) {
        return 'upcoming';
    }

    if (stepIndex < activeStepIndex) {
        return 'completed';
    }

    if (stepIndex === activeStepIndex) {
        return 'active';
    }

    return 'upcoming';
};
