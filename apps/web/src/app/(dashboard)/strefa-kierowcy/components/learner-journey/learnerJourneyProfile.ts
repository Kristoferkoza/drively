import { learnerJourneySteps } from './learnerJourneyStaticData';
import type { LearnerJourneyStepStatus } from './learnerJourneyTypes';

/**
 * Where the learner actually is, read from their course rather than a form.
 *
 * This used to run on Driver Zone preferences: the learner declared a stage and
 * the plan believed them. Two things were wrong with that. A declaration goes
 * stale the moment somebody passes an exam and does not go back to edit a
 * settings page, and it made the plan claim knowledge it did not have, since an
 * empty form and a learner between two lessons produced the same answer.
 *
 * The facts are already here: an enrolment exists or it does not, theory has a
 * done and a required count, practice has hours, and an exam has a status. So
 * the step is derived from them.
 */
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

/**
 * Read from the end of the plan backwards: the furthest fact wins.
 *
 * A passed state practical exam is the end of this road, so it outranks a
 * practice counter that nobody closed. A scheduled or failed state exam means
 * the learner is at the exam whatever the hours say, because that is the thing
 * standing in front of them.
 */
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
    /**
     * Null when nobody is signed in (L26-DZ-04): the plan is the same for
     * everyone, the position in it is not. A guest sees every step as upcoming,
     * which is what an unwalked route looks like.
     */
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
