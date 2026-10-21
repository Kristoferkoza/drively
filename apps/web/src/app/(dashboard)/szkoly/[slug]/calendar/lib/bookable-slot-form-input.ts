import { z } from 'zod';

import { timeHHmmSchema } from '@/lib/time/schemas';

import { validateBookableSlotDrafts } from './bookable-slot-generation';

export interface CreateBookableSlotsInput {
    schoolSlug: string;
    instructorUuid?: string;
    date: string;
    startTime: string;
    endTime: string;
    durationMinutes: number;
    note: string;
}

export interface HideBookableSlotInput {
    schoolSlug: string;
    slotUuid: string;
}

export interface RescheduleBookableSlotInput {
    schoolSlug: string;
    slotUuid: string;
    startTime: string;
    endTime: string;
}

export interface GenerateBookableSlotsPreviewInput {
    schoolSlug: string;
    instructorUuid?: string;
    dateFrom: string;
    dateTo: string;
    preferredDurationMinutes: number;
    replaceExistingFreeSlots: boolean;
}

export interface GeneratedBookableSlotCommitInput {
    schoolSlug: string;
    instructorUuid?: string;
    existingSlotUuidsToDelete: string[];
    slots: {
        date: string;
        startTime: string;
        endTime: string;
        durationMinutes: number;
    }[];
    note: string;
}

const BOOKABLE_SLOT_GENERATION_MAX_RANGE_DAYS = 31;

const DAY_IN_MS = 24 * 60 * 60 * 1000;

const getInclusiveIsoDateRangeDays = (dateFrom: string, dateTo: string) => {
    const fromTime = Date.parse(`${dateFrom}T00:00:00.000Z`);
    const toTime = Date.parse(`${dateTo}T00:00:00.000Z`);

    if (Number.isNaN(fromTime) || Number.isNaN(toTime)) return null;

    return Math.floor((toTime - fromTime) / DAY_IN_MS) + 1;
};

const generatedBookableSlotCommitPayloadSchema = z.object({
    existingSlotUuidsToDelete: z.array(z.uuid()).default([]),
    slots: z
        .array(
            z.object({
                date: z.iso.date(),
                startTime: timeHHmmSchema,
                endTime: timeHHmmSchema,
                durationMinutes: z.union([
                    z.literal(60),
                    z.literal(90),
                    z.literal(120),
                ]),
            }),
        )
        .min(1),
});

const getRequiredString = (formData: FormData, key: string) => {
    const value = formData.get(key);
    return typeof value === 'string' ? value.trim() : '';
};

const getOptionalString = (formData: FormData, key: string) =>
    getRequiredString(formData, key) || undefined;

const getRequiredTimeString = (formData: FormData, key: string) =>
    getRequiredString(formData, key).replace(/\s/g, '');

const parseBooleanString = (value: string) =>
    value === 'true' || value === 'on';

const parseDurationMinutes = (value: string) => Number(value);

const validateDurationMinutes = (durationMinutes: number, message: string) => {
    if ([60, 90, 120].includes(durationMinutes)) return null;
    return { success: false as const, message };
};

export const parseCreateBookableSlotsInput = (
    formData: FormData,
):
    | { success: true; data: CreateBookableSlotsInput }
    | { success: false; message: string } => {
    const schoolSlug = getRequiredString(formData, 'schoolSlug');
    const date = getRequiredString(formData, 'date');
    const startTime = getRequiredTimeString(formData, 'startTime');
    const endTime = getRequiredTimeString(formData, 'endTime');
    const durationMinutes = parseDurationMinutes(
        getRequiredString(formData, 'durationMinutes'),
    );

    if (!schoolSlug || !date || !startTime || !endTime) {
        return {
            success: false,
            message: 'Uzupełnij datę oraz godziny zakresu.',
        };
    }

    const durationError = validateDurationMinutes(
        durationMinutes,
        'Wybierz długość jazdy: 60, 90 albo 120 minut.',
    );
    if (durationError) return durationError;

    return {
        success: true,
        data: {
            schoolSlug,
            instructorUuid: getOptionalString(formData, 'instructorUuid'),
            date,
            startTime,
            endTime,
            durationMinutes,
            note: getRequiredString(formData, 'note'),
        },
    };
};

export const parseHideBookableSlotInput = (
    formData: FormData,
):
    | { success: true; data: HideBookableSlotInput }
    | { success: false; message: string } => {
    const schoolSlug = getRequiredString(formData, 'schoolSlug');
    const slotUuid = getRequiredString(formData, 'slotUuid');

    if (!schoolSlug || !slotUuid) {
        return {
            success: false,
            message:
                'Nie udało się rozpoznać terminu do ukrycia. Odśwież stronę i spróbuj ponownie.',
        };
    }

    return { success: true, data: { schoolSlug, slotUuid } };
};

export const parseRescheduleBookableSlotInput = (
    formData: FormData,
):
    | { success: true; data: RescheduleBookableSlotInput }
    | { success: false; message: string } => {
    const schoolSlug = getRequiredString(formData, 'schoolSlug');
    const slotUuid = getRequiredString(formData, 'slotUuid');
    const startTime = getRequiredTimeString(formData, 'startTime');
    const endTime = getRequiredTimeString(formData, 'endTime');

    if (!schoolSlug || !slotUuid || !startTime || !endTime) {
        return {
            success: false,
            message:
                'Nie udało się rozpoznać nowych godzin terminu. Odśwież stronę i spróbuj ponownie.',
        };
    }

    return {
        success: true,
        data: { schoolSlug, slotUuid, startTime, endTime },
    };
};

export const parseGenerateBookableSlotsPreviewInput = (
    formData: FormData,
):
    | { success: true; data: GenerateBookableSlotsPreviewInput }
    | { success: false; message: string } => {
    const schoolSlug = getRequiredString(formData, 'schoolSlug');
    const dateFrom = getRequiredString(formData, 'dateFrom');
    const dateTo = getRequiredString(formData, 'dateTo');
    const durationMinutes = parseDurationMinutes(
        getRequiredString(formData, 'preferredDurationMinutes'),
    );

    if (!schoolSlug || !dateFrom || !dateTo) {
        return {
            success: false,
            message:
                'Wybierz zakres dat, dla którego chcesz wygenerować wolne terminy.',
        };
    }

    if (dateTo < dateFrom) {
        return {
            success: false,
            message: 'Data końcowa nie może być wcześniejsza niż początkowa.',
        };
    }

    const rangeDays = getInclusiveIsoDateRangeDays(dateFrom, dateTo);
    if (
        rangeDays === null ||
        rangeDays > BOOKABLE_SLOT_GENERATION_MAX_RANGE_DAYS
    ) {
        return {
            success: false,
            message: 'Wybierz zakres generowania nie dłuższy niż 31 dni.',
        };
    }

    const durationError = validateDurationMinutes(
        durationMinutes,
        'Wybierz preferowaną długość jazdy: 60, 90 albo 120 minut.',
    );
    if (durationError) return durationError;

    return {
        success: true,
        data: {
            schoolSlug,
            instructorUuid: getOptionalString(formData, 'instructorUuid'),
            dateFrom,
            dateTo,
            preferredDurationMinutes: durationMinutes,
            replaceExistingFreeSlots: parseBooleanString(
                getRequiredString(formData, 'replaceExistingFreeSlots'),
            ),
        },
    };
};

export const parseGeneratedBookableSlotsCommitInput = (
    formData: FormData,
):
    | { success: true; data: GeneratedBookableSlotCommitInput }
    | { success: false; message: string } => {
    const schoolSlug = getRequiredString(formData, 'schoolSlug');
    const payloadJson = getRequiredString(formData, 'payload');

    if (!schoolSlug || !payloadJson) {
        return {
            success: false,
            message: 'Brakuje danych wygenerowanych terminów do zapisania.',
        };
    }

    let rawPayload: unknown;
    try {
        rawPayload = JSON.parse(payloadJson) as unknown;
    } catch {
        return {
            success: false,
            message:
                'Nie udało się odczytać wygenerowanych terminów. Odśwież stronę i spróbuj ponownie.',
        };
    }

    const parsedPayload =
        generatedBookableSlotCommitPayloadSchema.safeParse(rawPayload);

    if (!parsedPayload.success) {
        return {
            success: false,
            message: 'Sprawdź wygenerowane terminy przed zapisem.',
        };
    }

    const draftValidation = validateBookableSlotDrafts(
        parsedPayload.data.slots.map((slot, index) => ({
            id: `${slot.date}-${slot.startTime}-${slot.endTime}-${index}`,
            date: slot.date,
            startTime: slot.startTime,
            endTime: slot.endTime,
            durationMinutes: String(slot.durationMinutes),
        })),
    );

    if (!draftValidation.isValid) {
        const [firstIssue] = draftValidation.issues;
        return {
            success: false,
            message:
                firstIssue?.message ??
                'Popraw wygenerowane terminy przed zapisem.',
        };
    }

    return {
        success: true,
        data: {
            schoolSlug,
            instructorUuid: getOptionalString(formData, 'instructorUuid'),
            existingSlotUuidsToDelete:
                parsedPayload.data.existingSlotUuidsToDelete,
            slots: parsedPayload.data.slots,
            note: getRequiredString(formData, 'note'),
        },
    };
};
