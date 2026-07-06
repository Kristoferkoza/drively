'use client';

import { usePathname, useRouter, useSearchParams } from 'next/navigation';

import { useTranslations } from 'next-intl';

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
    const pathname = usePathname();
    const router = useRouter();
    const searchParams = useSearchParams();
    const t = useTranslations('theory.dashboard');

    if (licenseCategories.length === 0) return null;

    const options = licenseCategories.map((category) => ({
        value: category.code,
        label: category.name,
    }));

    const handleChange = (nextValue: string) => {
        const params = new URLSearchParams(searchParams.toString());
        params.set(THEORY_LICENSE_CATEGORY_SEARCH_PARAM, nextValue);
        router.push(`${pathname}?${params.toString()}`);
    };

    return (
        <SingleSelect
            label={t('licenseSelectLabel')}
            showLabel={false}
            options={options}
            value={selectedLicenseCategoryCode}
            onValueChange={handleChange}
            showClearOption={false}
            containerClassName="w-full min-w-56 sm:w-64"
        />
    );
};
