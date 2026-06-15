import type { CourseExtra } from './schemas';

export interface SelectedCourseExtra {
    uuid: string;
    quantity: number;
}

export interface SelectedCourseExtraDetails {
    extra: CourseExtra;
    quantity: number;
    unitPrice: number;
    totalPrice: number;
}

const getStorageKey = (courseUuid: string) =>
    `drively.courseEnrollment.${courseUuid}.extras`;

export const getCourseExtraUnitPrice = (
    extra: CourseExtra,
    quantity: number,
): number => {
    const matchingTier = extra.priceTiers
        .filter((tier) => tier.minQuantity <= quantity)
        .sort((a, b) => b.minQuantity - a.minQuantity)
        .at(0);

    return matchingTier?.unitPrice ?? extra.price;
};

export const getCourseExtraTotalPrice = (
    extra: CourseExtra,
    quantity: number,
): number => getCourseExtraUnitPrice(extra, quantity) * quantity;

export const normalizeCourseExtraQuantity = (
    extra: CourseExtra,
    quantity: number,
): number => {
    if (!extra.isQuantitySelectable) return 1;

    const minQuantity = Math.max(extra.minQuantity, 1);
    const maxQuantity = Math.max(extra.maxQuantity, minQuantity);

    return Math.min(Math.max(quantity, minQuantity), maxQuantity);
};

export const getSelectedCourseExtraDetails = (
    extras: CourseExtra[],
    selectedExtras: SelectedCourseExtra[],
): SelectedCourseExtraDetails[] => {
    const extrasByUuid = new Map(extras.map((extra) => [extra.uuid, extra]));

    return selectedExtras
        .map((selectedExtra) => {
            const extra = extrasByUuid.get(selectedExtra.uuid);
            if (!extra) return null;

            const quantity = normalizeCourseExtraQuantity(
                extra,
                selectedExtra.quantity,
            );
            const unitPrice = getCourseExtraUnitPrice(extra, quantity);

            return {
                extra,
                quantity,
                unitPrice,
                totalPrice: unitPrice * quantity,
            };
        })
        .filter((selection): selection is SelectedCourseExtraDetails =>
            Boolean(selection),
        );
};

export const parseStoredCourseExtraSelection = (
    value: string | null,
): SelectedCourseExtra[] => {
    if (!value) return [];

    try {
        const parsed: unknown = JSON.parse(value);
        if (!Array.isArray(parsed)) return [];

        return parsed
            .map((item) => {
                if (
                    typeof item !== 'object' ||
                    item === null ||
                    !('uuid' in item)
                ) {
                    return null;
                }

                const uuid = item.uuid;
                const quantity = 'quantity' in item ? item.quantity : 1;
                if (typeof uuid !== 'string') return null;

                return {
                    uuid,
                    quantity:
                        typeof quantity === 'number' && Number.isFinite(quantity)
                            ? Math.max(Math.floor(quantity), 1)
                            : 1,
                };
            })
            .filter((item): item is SelectedCourseExtra => Boolean(item));
    } catch {
        return [];
    }
};

export const readCourseExtraSelection = (
    courseUuid: string,
): SelectedCourseExtra[] => {
    if (typeof window === 'undefined') return [];

    return parseStoredCourseExtraSelection(
        window.sessionStorage.getItem(getStorageKey(courseUuid)),
    );
};

export const saveCourseExtraSelection = (
    courseUuid: string,
    selectedExtras: SelectedCourseExtra[],
) => {
    if (typeof window === 'undefined') return;

    if (selectedExtras.length === 0) {
        window.sessionStorage.removeItem(getStorageKey(courseUuid));
        return;
    }

    window.sessionStorage.setItem(
        getStorageKey(courseUuid),
        JSON.stringify(selectedExtras),
    );
};
