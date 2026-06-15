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

const getCourseExtraMinQuantity = (extra: CourseExtra): number =>
    Math.max(extra.minQuantity, 1);

const getCourseExtraMaxQuantity = (extra: CourseExtra): number =>
    Math.max(extra.maxQuantity, getCourseExtraMinQuantity(extra));

export const getCourseExtraQuantityStep = (extra: CourseExtra): number =>
    Math.max(extra.quantityStep, 1);

export const isCourseExtraQuantitySelectable = (extra: CourseExtra): boolean =>
    getCourseExtraMaxQuantity(extra) > getCourseExtraMinQuantity(extra);

export const getCourseExtraUnitPrice = (
    extra: CourseExtra,
    quantity: number,
): number => {
    const matchingRule = extra.discountRules
        .filter((rule) => rule.minQuantity <= quantity)
        .sort((a, b) => b.minQuantity - a.minQuantity)
        .at(0);

    return matchingRule?.unitPrice ?? extra.price;
};

export const getCourseExtraTotalPrice = (
    extra: CourseExtra,
    quantity: number,
): number => getCourseExtraUnitPrice(extra, quantity) * quantity;

export const normalizeCourseExtraQuantity = (
    extra: CourseExtra,
    quantity: number,
): number => {
    const minQuantity = getCourseExtraMinQuantity(extra);
    const maxQuantity = getCourseExtraMaxQuantity(extra);
    const quantityStep = getCourseExtraQuantityStep(extra);
    const integerQuantity = Number.isFinite(quantity)
        ? Math.floor(quantity)
        : minQuantity;
    const clampedQuantity = Math.min(
        Math.max(integerQuantity, minQuantity),
        maxQuantity,
    );
    const steppedOffset =
        Math.floor((clampedQuantity - minQuantity) / quantityStep) *
        quantityStep;

    return minQuantity + steppedOffset;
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


export const sanitizeCourseExtraSelection = (
    extras: CourseExtra[],
    selectedExtras: SelectedCourseExtra[],
): SelectedCourseExtra[] =>
    getSelectedCourseExtraDetails(extras, selectedExtras).map(
        ({ extra, quantity }) => ({
            uuid: extra.uuid,
            quantity,
        }),
    );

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
                    !('uuid' in item) ||
                    !('quantity' in item)
                ) {
                    return null;
                }

                const uuid = item.uuid;
                const quantity = item.quantity;
                if (typeof uuid !== 'string') return null;
                if (typeof quantity !== 'number' || !Number.isFinite(quantity)) {
                    return null;
                }

                return {
                    uuid,
                    quantity: Math.max(Math.floor(quantity), 1),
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
