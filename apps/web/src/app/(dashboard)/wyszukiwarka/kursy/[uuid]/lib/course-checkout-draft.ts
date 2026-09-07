import { BRAND_SLUG } from '@/lib/brand';
import type { CourseTheoryMode } from '@/lib/course-theory-options';

import type { SelectedCourseServiceAddon } from './course-service-addon-selection';

export interface CourseCheckoutDraft {
    selectedInstructorUuid: string | null;
    selectedVariantUuid: string | null;
    selectedServiceAddons: SelectedCourseServiceAddon[];
    selectedTheoryMode: CourseTheoryMode | null;
}

export const emptyCourseCheckoutDraft: CourseCheckoutDraft = {
    selectedInstructorUuid: null,
    selectedVariantUuid: null,
    selectedServiceAddons: [],
    selectedTheoryMode: null,
};

const getStorageKey = (courseUuid: string) =>
    `${BRAND_SLUG}.courseCheckout.${courseUuid}.draft`;

const parseOptionalUuid = (value: unknown): string | null =>
    typeof value === 'string' && value.trim() ? value : null;

const parseOptionalTheoryMode = (value: unknown): CourseTheoryMode | null => {
    if (value === 'ONLINE' || value === 'ON_SITE' || value === 'NONE') {
        return value;
    }

    return null;
};

const parseSelection = <T extends { uuid: string; quantity: number }>(
    value: unknown,
): T[] => {
    if (!Array.isArray(value)) return [];

    return value
        .map((item) => {
            if (
                typeof item !== 'object' ||
                item === null ||
                !('uuid' in item) ||
                !('quantity' in item)
            ) {
                return null;
            }

            const uuid = item.uuid;
            const quantity = item.quantity;
            if (typeof uuid !== 'string' || !uuid.trim()) return null;
            if (typeof quantity !== 'number' || !Number.isFinite(quantity)) {
                return null;
            }

            return {
                uuid,
                quantity: Math.max(Math.floor(quantity), 1),
            } as T;
        })
        .filter((item): item is T => Boolean(item));
};

export const parseCourseCheckoutDraft = (
    value: string | null,
): CourseCheckoutDraft => {
    if (!value) return emptyCourseCheckoutDraft;

    try {
        const parsed: unknown = JSON.parse(value);
        if (typeof parsed !== 'object' || parsed === null) {
            return emptyCourseCheckoutDraft;
        }

        const rawDraft = parsed as Record<string, unknown>;

        return {
            selectedInstructorUuid: parseOptionalUuid(
                rawDraft.selectedInstructorUuid,
            ),
            selectedVariantUuid: parseOptionalUuid(
                rawDraft.selectedVariantUuid,
            ),
            selectedServiceAddons: parseSelection<SelectedCourseServiceAddon>(
                rawDraft.selectedServiceAddons,
            ),
            selectedTheoryMode: parseOptionalTheoryMode(
                rawDraft.selectedTheoryMode,
            ),
        };
    } catch {
        return emptyCourseCheckoutDraft;
    }
};

export const hasCourseCheckoutDraft = (courseUuid: string): boolean => {
    if (typeof window === 'undefined') return false;

    return window.sessionStorage.getItem(getStorageKey(courseUuid)) !== null;
};

export const readCourseCheckoutDraft = (
    courseUuid: string,
): CourseCheckoutDraft => {
    if (typeof window === 'undefined') return emptyCourseCheckoutDraft;

    return parseCourseCheckoutDraft(
        window.sessionStorage.getItem(getStorageKey(courseUuid)),
    );
};

export const saveCourseCheckoutDraft = (
    courseUuid: string,
    draft: CourseCheckoutDraft,
) => {
    if (typeof window === 'undefined') return;

    window.sessionStorage.setItem(
        getStorageKey(courseUuid),
        JSON.stringify(draft),
    );
};

export const clearCourseCheckoutDraft = (courseUuid: string) => {
    if (typeof window === 'undefined') return;

    window.sessionStorage.removeItem(getStorageKey(courseUuid));
};
