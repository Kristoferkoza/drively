import type { ValidationResult } from '@/lib/actions';
import { createFieldGetter } from '@/lib/form';

import {
    createAnnouncementSchema,
    updateAnnouncementSchema,
    type UpdateAnnouncementInput,
} from '../schemas';

import type {
    CreateAnnouncementInput,
    UpdateAnnouncementActionInput,
} from './types';

const toBoolean = (v: unknown): boolean => {
    if (v === true) return true;
    if (v === false) return false;
    if (typeof v === 'string') {
        const s = v.trim().toLowerCase();
        return s === 'true' || s === '1' || s === 'on' || s === 'yes';
    }
    return false;
};

export const toPublishedAt = (value?: string): string | undefined => {
    const trimmed = value?.trim();
    if (!trimmed) return undefined;

    return new Date(`${trimmed}T00:00:00.000Z`).toISOString();
};

export const parseCreateAnnouncementInput = (
    formData: FormData,
): ValidationResult<CreateAnnouncementInput> => {
    const field = createFieldGetter(formData);

    const validatedFields = createAnnouncementSchema.safeParse({
        schoolUuid: field('schoolUuid'),
        title: field('title'),
        content: field('content'),
        pinned: toBoolean(field('pinned')),
        deadline: field('deadline'),
    });

    if (!validatedFields.success) {
        return { success: false };
    }

    return { success: true, data: validatedFields.data };
};

export const getAnnouncementUpdateInput = (
    schoolUuid: string,
    announcementUuid: string,
    input: UpdateAnnouncementInput,
): ValidationResult<UpdateAnnouncementActionInput> => {
    const validatedFields = updateAnnouncementSchema.safeParse(input);
    if (!validatedFields.success) {
        return { success: false };
    }

    return {
        success: true,
        data: {
            schoolUuid,
            announcementUuid,
            payload: validatedFields.data,
        },
    };
};
