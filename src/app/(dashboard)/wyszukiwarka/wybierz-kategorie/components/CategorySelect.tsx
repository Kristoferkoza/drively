'use client';

import { useCallback, useState } from 'react';
import Link from 'next/link';

import { ArrowRight } from 'lucide-react';

import { Button } from '@/components/ui/button';

import { AvailableCategories } from './AvailableCategories';
import type { LicenseCategoryCode } from '@/lib/category';

export const CategorySelect = () => {
    const [selectedCategory, setSelectedCategory] = useState<LicenseCategoryCode | null>(
        null,
    );

    const handleSelect = useCallback((name: LicenseCategoryCode) => {
        setSelectedCategory(name);
    }, []);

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

            <div className="from-background via-background fixed right-0 bottom-20 left-0 bg-linear-to-t to-transparent p-4 md:static md:bg-none md:p-0">
                <Button asChild className="w-full" disabled={!selectedCategory}>
                    <Link
                        href={{
                            pathname: '/wyszukiwarka/szkoly',
                            query: { kategoria: selectedCategory ?? undefined },
                        }}
                    >
                        Szukaj szkół jazdy
                        <ArrowRight className="size-4" aria-hidden="true" />
                    </Link>
                </Button>
            </div>
        </>
    );
};
