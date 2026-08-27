import { parseApiErrorResponse, parseApiFieldErrors } from '@/lib/api-errors';
import type { FormState } from '@/types/formState';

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
    /**
     * The backend rejected the slot for being outside the instructor's
     * availability, the same rejection the calendar's drag-to-reschedule flow
     * already recovers from by offering a one-off availability exception
     * (QA-WEB-001). Distinct from `fieldErrors`, because it drives a
     * dedicated confirmation step, not a field-level message.
     */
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

const hasAvailabilityCode = (body: unknown): boolean => {
    if (!body || typeof body !== 'object') return false;
    const availability = (body as Record<string, unknown>).availability;
    return (
        Array.isArray(availability) &&
        availability.includes('outside_instructor_availability')
    );
};

export const getLessonErrorState = async (
    response: Response,
    fallback: string,
): Promise<LessonFormState> => {
    // Read a clone first: this shape needs its own message rather than the
    // machine code ("outside_instructor_availability") parseApiErrorResponse
    // would otherwise surface, and a Response body can only be read once.
    const body = await response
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
