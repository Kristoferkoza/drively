import {
    collectApiErrorCodes,
    parseApiErrorResponse,
    parseApiFieldErrors,
} from '@/lib/api-errors';
import type { FormState } from '@/types/form-state';

export const lessonFieldErrorKeys = [
    'schoolSlug',
    'lessonUuid',
    'lessonSourceKey',
    'enrollmentUuid',
    'drivingHourBalanceUuid',
    'instructorUuid',
    'vehicleUuid',
    'category',
    'lessonDate',
    'startTime',
    'startsAt',
    'durationMinutes',
    'endsAt',
    'practiceUnits',
    'topic',
    'startLocation',
    'startLocationNote',
    'requiresStudentConfirmation',
    'completionNote',
] as const;

type LessonFieldName = (typeof lessonFieldErrorKeys)[number];

export type LessonFieldErrors = Partial<Record<LessonFieldName, string>>;

export interface LessonFormState extends FormState {
    fieldErrors?: LessonFieldErrors;
    /** Distinct from `fieldErrors`: it drives a confirmation step, not a field message. */
    needsAvailability?: boolean;
}

const toSnakeCase = (name: string): string =>
    name.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`);

// The backend names a field in camelCase, in snake_case or after its relation.
const LESSON_FIELD_MAP: Record<string, LessonFieldName> = {
    ...Object.fromEntries(
        lessonFieldErrorKeys.flatMap((name): [string, LessonFieldName][] => [
            [name, name],
            [toSnakeCase(name), name],
        ]),
    ),
    enrollment: 'enrollmentUuid',
    driving_hour_balance: 'drivingHourBalanceUuid',
    instructor: 'instructorUuid',
    vehicle: 'vehicleUuid',
    start: 'startsAt',
    end: 'endsAt',
};

// Where a field error lands in the scheduling form: the backend's time and
// source names collapse onto the field the person actually edits.
const SCHEDULE_FORM_FIELDS = {
    schoolSlug: 'schoolSlug',
    lessonSourceKey: 'lessonSourceKey',
    enrollmentUuid: 'lessonSourceKey',
    drivingHourBalanceUuid: 'lessonSourceKey',
    instructorUuid: 'instructorUuid',
    vehicleUuid: 'vehicleUuid',
    category: 'category',
    lessonDate: 'lessonDate',
    startTime: 'startTime',
    startsAt: 'lessonDate',
    durationMinutes: 'durationMinutes',
    endsAt: 'durationMinutes',
    practiceUnits: 'durationMinutes',
    topic: 'topic',
    startLocation: 'startLocation',
    startLocationNote: 'startLocationNote',
} as const satisfies Partial<Record<LessonFieldName, string>>;

export const LESSON_SCHEDULE_FORM_FIELDS = {
    ...SCHEDULE_FORM_FIELDS,
    lessonUuid: 'lessonUuid',
    requiresStudentConfirmation: 'requiresStudentConfirmation',
} as const;

export const BACKDATED_LESSON_FORM_FIELDS = {
    ...SCHEDULE_FORM_FIELDS,
    completionNote: 'completionNote',
} as const;

const hasAvailabilityCode = (body: unknown): boolean =>
    collectApiErrorCodes(body).includes('outside_instructor_availability');

export const getLessonErrorState = async (
    response: Response,
    fallback: string,
): Promise<LessonFormState> => {
    // Read a clone first: this code drives a confirmation step rather than a
    // message, and a Response body can only be read once.
    const body: unknown = await response
        .clone()
        .json()
        .catch(() => null);
    if (hasAvailabilityCode(body)) {
        return {
            success: false,
            needsAvailability: true,
            message: 'Termin jest poza dostępnością instruktora.',
        };
    }

    const error = await parseApiErrorResponse(response, fallback);
    const fieldErrors = parseApiFieldErrors<LessonFieldName>(
        error.raw,
        LESSON_FIELD_MAP,
    );

    return {
        success: false,
        message: error.message,
        ...(Object.keys(fieldErrors).length > 0 ? { fieldErrors } : {}),
    };
};
