import { createLoader, parseAsString } from 'nuqs/server';

export const loadCheckoutParams = createLoader({
    category: parseAsString.withDefault(''),
    instructor: parseAsString.withDefault(''),
    extras: parseAsString.withDefault(''),
    variant: parseAsString.withDefault(''),
});

export type CheckoutSearchParamsInput = Record<
    string,
    string | string[] | undefined
>;

export const loadCourseCheckoutSearchParams = async (
    searchParams: CheckoutSearchParamsInput,
) => {
    return await loadCheckoutParams(searchParams);
};
