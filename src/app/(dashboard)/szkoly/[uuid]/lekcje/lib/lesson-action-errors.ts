import { parseApiErrorResponse, parseApiFieldErrors } from '@/lib/api-errors';
import type { FormState } from '@/types/formState';

export interface LessonFieldErrors {
    enrollmentUuid?: string;
    drivingHourBalanceUuid?: string;
    instructorUuid?: string;
    vehicleUuid?: string;
    startsAt?: string;
    endsAt?: string;
    practiceUnits?: string;
    topic?: string;
    startLocation?: string;
    startLocationNote?: string;
}

export interface LessonFormState extends FormState {
    fieldErrors?: LessonFieldErrors;
}

type LessonFieldName = keyof LessonFieldErrors;

const LESSON_FIELD_MAP: Record<string, LessonFieldName> = {
    enrollmentUuid: 'enrollmentUuid',
    enrollment: 'enrollmentUuid',
    drivingHourBalanceUuid: 'drivingHourBalanceUuid',
    driving_hour_balance: 'drivingHourBalanceUuid',
    driving_hour_balance_uuid: 'drivingHourBalanceUuid',
    instructorUuid: 'instructorUuid',
    instructor: 'instructorUuid',
    vehicleUuid: 'vehicleUuid',
    vehicle: 'vehicleUuid',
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
};

export const getLessonErrorState = async (
    response: Response,
    fallback: string,
): Promise<LessonFormState> => {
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
