import 'server-only';

import { api, query } from '@/server';
import { schoolsApiPaths } from '@/server/api-paths/schools';
import { readMutation } from '@/server/read-mutation';

import {
    rawSchoolStudentDetailSchema,
    rawStudentInstructorOptionsResponseSchema,
    type SchoolStudentDetail,
    type StudentInstructorAssignmentInput,
    type StudentInstructorOptionsResponse,
    type StudentInstructorProposalCancelInput,
    type StudentInstructorProposalInput,
} from '../schemas';

export const getSchoolStudentInstructorOptions = async (
    schoolSlug: string,
    courseUuid: string,
): Promise<StudentInstructorOptionsResponse | null> => {
    return query(
        schoolsApiPaths.membershipStudentInstructor.format({
            schoolSlug,
            courseUuid,
        }),
        rawStudentInstructorOptionsResponseSchema,
        { nullableStatuses: [403, 404] },
    );
};

export const updateSchoolStudentInstructor = async (
    input: StudentInstructorAssignmentInput,
): Promise<SchoolStudentDetail | null> => {
    const response = await api.patch(
        schoolsApiPaths.membershipStudentInstructor.format({
            schoolSlug: input.schoolSlug,
            courseUuid: input.courseUuid,
        }),
        {
            instructorUuid: input.instructorUuid || null,
            note: input.note ?? '',
            overrideReason: input.overrideReason ?? '',
        },
    );

    const result = await readMutation(response, {
        key: 'student',
        parse: (raw) => rawSchoolStudentDetailSchema.parse(raw),
        fallbackMessage: '',
        failureCode: 'SCHOOL_STUDENT_INSTRUCTOR_UPDATE_FAILED',
        refusalStatuses: [403, 404],
    });
    return result.student;
};

export const createSchoolStudentInstructorProposal = async (
    input: StudentInstructorProposalInput,
): Promise<SchoolStudentDetail | null> => {
    const response = await api.post(
        schoolsApiPaths.membershipStudentInstructorProposals.format({
            schoolSlug: input.schoolSlug,
            courseUuid: input.courseUuid,
        }),
        {
            instructorUuid: input.instructorUuid,
            reason: input.reason,
            message: input.message ?? '',
        },
    );

    const result = await readMutation(response, {
        key: 'student',
        parse: (raw) => rawSchoolStudentDetailSchema.parse(raw),
        fallbackMessage: '',
        failureCode: 'SCHOOL_STUDENT_INSTRUCTOR_PROPOSAL_CREATE_FAILED',
        refusalStatuses: [403, 404],
    });
    return result.student;
};

export const cancelSchoolStudentInstructorProposal = async (
    input: StudentInstructorProposalCancelInput,
): Promise<SchoolStudentDetail | null> => {
    const response = await api.patch(
        schoolsApiPaths.membershipStudentInstructorProposalCancel.format({
            schoolSlug: input.schoolSlug,
            courseUuid: input.courseUuid,
            proposalUuid: input.proposalUuid,
        }),
        { note: input.note ?? '' },
    );

    const result = await readMutation(response, {
        key: 'student',
        parse: (raw) => rawSchoolStudentDetailSchema.parse(raw),
        fallbackMessage: '',
        failureCode: 'SCHOOL_STUDENT_INSTRUCTOR_PROPOSAL_CANCEL_FAILED',
        refusalStatuses: [403, 404],
    });
    return result.student;
};
