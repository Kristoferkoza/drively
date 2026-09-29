import {
    collectApiErrorCodes,
    parseApiErrorResponse,
    parseApiFieldErrors,
} from '@/lib/api-errors';
import type { FormState } from '@/types/form-state';

export interface LessonFieldErrors {
    schoolSlug?: string;
    lessonUuid?: string;
    lessonSourceKey?: string;
    enrollmentUuid?: string;
    drivingHourBalanceUuid?: string;
    instructorUuid?: string;
    vehicleUuid?: string;
    category?: string;
    lessonDate?: string;
    startTime?: string;
    startsAt?: string;
    durationMinutes?: string;
    endsAt?: string;
    practiceUnits?: string;
    topic?: string;
    startLocation?: string;
    startLocationNote?: string;
    requiresStudentConfirmation?: string;
    completionNote?: string;
}

export interface LessonFormState extends FormState {
    fieldErrors?: LessonFieldErrors;
    /** Distinct from `fieldErrors`: it drives a confirmation step, not a field message. */
    needsAvailability?: boolean;
}

type LessonFieldName = keyof LessonFieldErrors;

const LESSON_FIELD_MAP: Record<string, LessonFieldName> = {
    lessonSourceKey: 'lessonSourceKey',
    schoolSlug: 'schoolSlug',
    lessonUuid: 'lessonUuid',
    enrollmentUuid: 'enrollmentUuid',
    enrollment: 'enrollmentUuid',
    drivingHourBalanceUuid: 'drivingHourBalanceUuid',
    driving_hour_balance: 'drivingHourBalanceUuid',
    driving_hour_balance_uuid: 'drivingHourBalanceUuid',
    instructorUuid: 'instructorUuid',
    instructor: 'instructorUuid',
    vehicleUuid: 'vehicleUuid',
    vehicle: 'vehicleUuid',
    category: 'category',
    lessonDate: 'lessonDate',
    lesson_date: 'lessonDate',
    startTime: 'startTime',
    start_time: 'startTime',
    durationMinutes: 'durationMinutes',
    duration_minutes: 'durationMinutes',
    startsAt: 'startsAt',
    starts_at: 'startsAt',
    start: 'startsAt',
    endsAt: 'endsAt',
    ends_at: 'endsAt',
    end: 'endsAt',
    practiceUnits: 'practiceUnits',
    practice_units: 'practiceUnits',
    topic: 'topic',
    startLocation: 'startLocation',
    start_location: 'startLocation',
    startLocationNote: 'startLocationNote',
    start_location_note: 'startLocationNote',
    requiresStudentConfirmation: 'requiresStudentConfirmation',
    requires_student_confirmation: 'requiresStudentConfirmation',
    completionNote: 'completionNote',
    completion_note: 'completionNote',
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
} as const;

export const LESSON_SCHEDULE_FORM_FIELDS = {
    ...SCHEDULE_FORM_FIELDS,
    lessonUuid: 'lessonUuid',
    requiresStudentConfirmation: 'requiresStudentConfirmation',
} as const;

export const BACKDATED_LESSON_FORM_FIELDS = {
    ...SCHEDULE_FORM_FIELDS,
    completionNote: 'completionNote',
} as const;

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
] as const satisfies readonly LessonFieldName[];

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
