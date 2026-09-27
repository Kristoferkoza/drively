import 'server-only';

import {
    rawCourseExamSchema,
    type CourseExam,
    type CourseExamStatus,
} from '@/lib/course-exams/schemas';
import { api } from '@/server';
import { myCoursesApiPaths } from '@/server/api-paths/my-courses';
import { readMutation } from '@/server/read-mutation';

import {
    type CreateMyCourseStateExam,
    type RecordMyCourseTheoryResult,
} from '../schemas';

const STATE_EXAM_CREATE_ERROR_MESSAGE = 'Nie udało się zapisać egzaminu.';

type MyCourseStateExamWriteInput = CreateMyCourseStateExam & {
    examKind: 'STATE';
    status: CourseExamStatus;
};

export const createMyCourseStateExam = async (
    uuid: string,
    input: MyCourseStateExamWriteInput,
): Promise<{ exam: CourseExam | null; errorMessage?: string }> => {
    // The student sets only the term here; a theory result goes through
    // recordMyCourseTheoryResult, so those keys are omitted rather than sent as null.
    const payload: Record<string, unknown> = {
        examKind: input.examKind,
        examType: input.examType,
        status: input.status,
        scheduledAt: input.scheduledAt,
        resultNote: input.resultNote ?? '',
    };
    const response = await api.post(
        myCoursesApiPaths.exams.format({ courseUuid: uuid }),
        payload,
    );
    return readMutation(response, {
        key: 'exam',
        parse: (raw) => rawCourseExamSchema.parse(raw),
        fallbackMessage: STATE_EXAM_CREATE_ERROR_MESSAGE,
        failureCode: 'MY_COURSE_EXAM_CREATE_FAILED',
    });
};

// The learner may enter a WORD theory result; the practical one counts towards
// the school's pass rate, so the backend takes it from the administrator only.
export const recordMyCourseTheoryResult = async (
    courseUuid: string,
    input: RecordMyCourseTheoryResult,
): Promise<{ exam: CourseExam | null; errorMessage?: string }> => {
    const response = await api.patch(
        myCoursesApiPaths.exam.format({ courseUuid, examUuid: input.examUuid }),
        {
            examType: 'THEORY',
            status: input.result,
            expectedUpdatedAt: input.expectedUpdatedAt,
        },
    );
    return readMutation(response, {
        key: 'exam',
        parse: (raw) => rawCourseExamSchema.parse(raw),
        fallbackMessage: 'Nie udało się zapisać wyniku egzaminu.',
        failureCode: 'MY_COURSE_EXAM_RESULT_FAILED',
    });
};
