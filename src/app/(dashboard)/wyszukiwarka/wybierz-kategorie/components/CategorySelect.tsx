'use client';

import { useCallback, useState } from 'react';
import { useRouter } from 'next/navigation';

import { SectionHeader } from '@/components/SectionHeader';

import type { LicenseCategoryCode } from '@/lib/category';

import { AvailableCategories } from './AvailableCategories';
import { CategorySelectCTA } from './CategorySelectCTA';

export const CategorySelect = ({ dateOfBirth }: { dateOfBirth: Date }) => {
    const router = useRouter();

    const [selectedCategory, setSelectedCategory] =
        useState<LicenseCategoryCode | null>(null);

    const handleSelect = useCallback((name: LicenseCategoryCode) => {
        setSelectedCategory(name);
    }, []);

    const handleGo = useCallback(() => {
        if (!selectedCategory) return;

        const qs = new URLSearchParams({ kategoria: selectedCategory });
        router.push(`/wyszukiwarka/szkoly?${qs.toString()}`);
    }, [router, selectedCategory]);

    return (
        <>
            <div className="space-y-3">
                <SectionHeader label="Dostępne kategorie" />

                <AvailableCategories
                    selectedCategory={selectedCategory}
                    handleSelect={handleSelect}
                    dateOfBirth={dateOfBirth}
                />
            </div>

            <CategorySelectCTA
                disabled={!selectedCategory}
                onClick={handleGo}
            />
        </>
    );
};
