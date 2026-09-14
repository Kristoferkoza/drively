'use client';

import { parseAsString, useQueryState } from 'nuqs';

import { SingleSelect } from '@/components/select';

import type { TheoryLicenseCategory } from '../lib/license-category-types';
import { THEORY_LICENSE_CATEGORY_SEARCH_PARAM } from '../lib/license-category-url';

interface TheoryLicenseCategorySelectProps {
    licenseCategories: TheoryLicenseCategory[];
    selectedLicenseCategoryCode: string;
}

export const TheoryLicenseCategorySelect = ({
    licenseCategories,
    selectedLicenseCategoryCode,
}: TheoryLicenseCategorySelectProps) => {
    const [, setLicenseCategoryCode] = useQueryState(
        THEORY_LICENSE_CATEGORY_SEARCH_PARAM,
        parseAsString.withOptions({ shallow: false, history: 'push' }),
    );

    if (licenseCategories.length === 0) return null;

    const options = licenseCategories.map((category) => ({
        value: category.code,
        label: category.name,
    }));

    const handleChange = (nextValue: string) => {
        void setLicenseCategoryCode(nextValue);
    };

    return (
        <SingleSelect
            label="Kategoria prawa jazdy"
            showLabel={false}
            options={options}
            value={selectedLicenseCategoryCode}
            onValueChange={handleChange}
            showClearOption={false}
            containerClassName="w-full min-w-56 sm:w-64"
        />
    );
};
