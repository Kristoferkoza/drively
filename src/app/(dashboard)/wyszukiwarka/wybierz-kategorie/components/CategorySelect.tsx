'use client';

import { useCallback, useState } from 'react';
import { useRouter } from 'next/navigation';

import { SectionHeader } from '@/components/SectionHeader';

import type { LicenseCategory, LicenseCategoryCode } from '@/lib/category';
import { appendQueryString, searchRoutes } from '@/lib/routes';

import { AvailableCategories } from './AvailableCategories';
import { CategorySelectCTA } from './CategorySelectCTA';

export const CategorySelect = ({
    categories,
}: {
    categories: LicenseCategory[];
}) => {
    const router = useRouter();

    const [selectedCategory, setSelectedCategory] =
        useState<LicenseCategoryCode | null>(null);

    const handleSelect = useCallback((name: LicenseCategoryCode) => {
        setSelectedCategory(name);
    }, []);

    const handleGo = useCallback(() => {
        if (!selectedCategory) return;

        const qs = new URLSearchParams({ kategoria: selectedCategory });
        router.push(appendQueryString(searchRoutes.schools.format(), qs));
    }, [router, selectedCategory]);

    return (
        <>
            <div className="space-y-3">
                <SectionHeader label="Dostępne kategorie" />

                <AvailableCategories
                    categories={categories}
                    selectedCategory={selectedCategory}
                    handleSelect={handleSelect}
                />
            </div>

            <CategorySelectCTA
                disabled={!selectedCategory}
                onClick={handleGo}
            />
        </>
    );
};
