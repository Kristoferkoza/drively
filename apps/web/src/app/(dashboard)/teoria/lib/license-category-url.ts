import { firstSearchParam } from '@/utils/first-search-param';

export const DEFAULT_THEORY_LICENSE_CATEGORY = 'B';
export const THEORY_LICENSE_CATEGORY_SEARCH_PARAM = 'licenseCategory';

const getTheoryLicenseCategoryQuery = (licenseCategoryCode: string): string => {
    const params = new URLSearchParams();
    params.set(THEORY_LICENSE_CATEGORY_SEARCH_PARAM, licenseCategoryCode);
    return params.toString();
};

export const getTheoryHrefWithLicenseCategory = (
    pathname: string,
    licenseCategoryCode: string,
): string =>
    `${pathname}?${getTheoryLicenseCategoryQuery(licenseCategoryCode)}`;

export const readTheoryLicenseCategoryFromSearchParams = (
    searchParams: Record<string, string | string[] | undefined>,
): string | undefined => {
    return firstSearchParam(searchParams.licenseCategory);
};
