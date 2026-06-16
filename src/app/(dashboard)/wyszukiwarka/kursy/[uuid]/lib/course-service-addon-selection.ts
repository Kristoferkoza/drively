import { getSchoolServiceUnitPriceForQuantity } from '@/lib/school-services';

import type { CourseServiceAddon } from './schemas';

export interface SelectedCourseServiceAddon {
    uuid: string;
    quantity: number;
}

export interface SelectedCourseServiceAddonDetails {
    addon: CourseServiceAddon;
    quantity: number;
    unitPrice: number;
    totalPrice: number;
}

const getStorageKey = (courseUuid: string) =>
    `drively.courseEnrollment.${courseUuid}.serviceAddons`;

const getCourseServiceAddonMinQuantity = (addon: CourseServiceAddon): number =>
    Math.max(addon.minQuantity, 1);

const getCourseServiceAddonMaxQuantity = (addon: CourseServiceAddon): number =>
    Math.max(addon.maxQuantity, getCourseServiceAddonMinQuantity(addon));

export const isCourseServiceAddonQuantitySelectable = (
    addon: CourseServiceAddon,
): boolean =>
    getCourseServiceAddonMaxQuantity(addon) >
    getCourseServiceAddonMinQuantity(addon);

export const getCourseServiceAddonUnitPrice = (
    addon: CourseServiceAddon,
    quantity: number,
): number =>
    getSchoolServiceUnitPriceForQuantity({
        basePrice: addon.price,
        discountRules: addon.discountRules,
        quantity,
    });

export const normalizeCourseServiceAddonQuantity = (
    addon: CourseServiceAddon,
    quantity: number,
): number => {
    const minQuantity = getCourseServiceAddonMinQuantity(addon);
    const maxQuantity = getCourseServiceAddonMaxQuantity(addon);
    const integerQuantity = Number.isFinite(quantity)
        ? Math.floor(quantity)
        : minQuantity;

    return Math.min(Math.max(integerQuantity, minQuantity), maxQuantity);
};

export const getSelectedCourseServiceAddonDetails = (
    addons: CourseServiceAddon[],
    selectedAddons: SelectedCourseServiceAddon[],
): SelectedCourseServiceAddonDetails[] => {
    const addonsByUuid = new Map(addons.map((addon) => [addon.uuid, addon]));

    return selectedAddons
        .map((selectedAddon) => {
            const addon = addonsByUuid.get(selectedAddon.uuid);
            if (!addon) return null;

            const quantity = normalizeCourseServiceAddonQuantity(
                addon,
                selectedAddon.quantity,
            );
            const unitPrice = getCourseServiceAddonUnitPrice(addon, quantity);

            return {
                addon,
                quantity,
                unitPrice,
                totalPrice: unitPrice * quantity,
            };
        })
        .filter((selection): selection is SelectedCourseServiceAddonDetails =>
            Boolean(selection),
        );
};

export const sanitizeCourseServiceAddonSelection = (
    addons: CourseServiceAddon[],
    selectedAddons: SelectedCourseServiceAddon[],
): SelectedCourseServiceAddon[] =>
    getSelectedCourseServiceAddonDetails(addons, selectedAddons).map(
        ({ addon, quantity }) => ({
            uuid: addon.uuid,
            quantity,
        }),
    );

export const parseStoredCourseServiceAddonSelection = (
    value: string | null,
): SelectedCourseServiceAddon[] => {
    if (!value) return [];

    try {
        const parsed: unknown = JSON.parse(value);
        if (!Array.isArray(parsed)) return [];

        return parsed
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
                if (typeof uuid !== 'string') return null;
                if (
                    typeof quantity !== 'number' ||
                    !Number.isFinite(quantity)
                ) {
                    return null;
                }

                return {
                    uuid,
                    quantity: Math.max(Math.floor(quantity), 1),
                };
            })
            .filter((item): item is SelectedCourseServiceAddon =>
                Boolean(item),
            );
    } catch {
        return [];
    }
};

export const readCourseServiceAddonSelection = (
    courseUuid: string,
): SelectedCourseServiceAddon[] => {
    if (typeof window === 'undefined') return [];

    return parseStoredCourseServiceAddonSelection(
        window.sessionStorage.getItem(getStorageKey(courseUuid)),
    );
};

export const saveCourseServiceAddonSelection = (
    courseUuid: string,
    selectedAddons: SelectedCourseServiceAddon[],
) => {
    if (typeof window === 'undefined') return;

    if (selectedAddons.length === 0) {
        window.sessionStorage.removeItem(getStorageKey(courseUuid));
        return;
    }

    window.sessionStorage.setItem(
        getStorageKey(courseUuid),
        JSON.stringify(selectedAddons),
    );
};
