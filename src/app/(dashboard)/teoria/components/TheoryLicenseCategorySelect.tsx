'use client';

import { usePathname, useRouter, useSearchParams } from 'next/navigation';

import { SingleSelect } from '@/components/select';

import { THEORY_LICENSE_CATEGORY_SEARCH_PARAM } from '../lib/license-category-url';
import type { TheoryLicenseCategory } from '../lib/license-category-types';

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
        <div className="border-border bg-card rounded-lg border p-4">
            <SingleSelect
                label="Kategoria prawa jazdy"
                options={options}
                value={selectedLicenseCategoryCode}
                onValueChange={handleChange}
                showClearOption={false}
                containerClassName="max-w-xs"
            />
        </div>
    );
};
