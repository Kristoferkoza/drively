'use client';

import { useCallback, useState } from 'react';
import { useRouter } from 'next/navigation';

import { ArrowRight } from 'lucide-react';

import { Button } from '@/components/ui/button';

import type { LicenseCategoryCode } from '@/lib/category';

import { AvailableCategories } from './AvailableCategories';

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

            <div className="from-background via-background fixed right-0 bottom-18 left-0 bg-linear-to-t to-transparent p-4 md:static md:bg-none md:p-0">
                <Button
                    className="w-full"
                    disabled={!selectedCategory}
                    onClick={handleGo}
                >
                    Szukaj szkół jazdy
                    <ArrowRight
                        className="size-4 shrink-0"
                        aria-hidden="true"
                    />
                </Button>
            </div>
        </>
    );
};
