import type { SelectedCourseExtra } from './course-extra-selection';
import type { SelectedCourseServiceAddon } from './course-service-addon-selection';

export interface CourseCheckoutDraft {
    selectedInstructorUuid: string | null;
    selectedVariantUuid: string | null;
    selectedExtras: SelectedCourseExtra[];
    selectedServiceAddons: SelectedCourseServiceAddon[];
}

export const emptyCourseCheckoutDraft: CourseCheckoutDraft = {
    selectedInstructorUuid: null,
    selectedVariantUuid: null,
    selectedExtras: [],
    selectedServiceAddons: [],
};

const getStorageKey = (courseUuid: string) =>
    `drively.courseCheckout.${courseUuid}.draft`;

const parseOptionalUuid = (value: unknown): string | null =>
    typeof value === 'string' && value.trim() ? value : null;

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
            selectedVariantUuid: parseOptionalUuid(rawDraft.selectedVariantUuid),
            selectedExtras: parseSelection<SelectedCourseExtra>(
                rawDraft.selectedExtras,
            ),
            selectedServiceAddons: parseSelection<SelectedCourseServiceAddon>(
                rawDraft.selectedServiceAddons,
            ),
        };
    } catch {
        return emptyCourseCheckoutDraft;
    }
};

export const readCourseCheckoutDraft = (
    courseUuid: string,
): CourseCheckoutDraft => {
    if (typeof window === 'undefined') return emptyCourseCheckoutDraft;

    return parseCourseCheckoutDraft(
        window.sessionStorage.getItem(getStorageKey(courseUuid)),
    );
};

export const isEmptyCourseCheckoutDraft = (
    draft: CourseCheckoutDraft,
): boolean =>
    !draft.selectedInstructorUuid &&
    !draft.selectedVariantUuid &&
    draft.selectedExtras.length === 0 &&
    draft.selectedServiceAddons.length === 0;

export const saveCourseCheckoutDraft = (
    courseUuid: string,
    draft: CourseCheckoutDraft,
) => {
    if (typeof window === 'undefined') return;

    const storageKey = getStorageKey(courseUuid);
    if (isEmptyCourseCheckoutDraft(draft)) {
        window.sessionStorage.removeItem(storageKey);
        return;
    }

    window.sessionStorage.setItem(storageKey, JSON.stringify(draft));
};

export const clearCourseCheckoutDraft = (courseUuid: string) => {
    if (typeof window === 'undefined') return;

    window.sessionStorage.removeItem(getStorageKey(courseUuid));
};
