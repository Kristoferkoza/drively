'use client';

import { useCallback, useState } from 'react';
import { useRouter } from 'next/navigation';

import type { LicenseCategoryCode } from '@/lib/category';

import { AvailableCategories } from './AvailableCategories';
import { CategorySelectCTA } from './CategorySelectCTA';

export const CategorySelect = () => {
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
                <h2 className="text-muted-foreground text-lg font-bold uppercase">
                    Dostępne kategorie
                </h2>

                <AvailableCategories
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
