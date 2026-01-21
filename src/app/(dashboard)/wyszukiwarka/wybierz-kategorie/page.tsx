'use client';

import { useCallback, useState } from 'react';
import Link from 'next/link';

import { ArrowRight, GraduationCap } from 'lucide-react';

import { DashboardHeader } from '@/components/DashboardHeader';
import { NoticeBox } from '@/components/NoticeBox';
import { Button } from '@/components/ui/button';

import { AvailableCategories } from './components/AvailableCategories';

export default function CourseCategorySelectPage() {
    const [selectedCategory, setSelectedCategory] = useState<string | null>(
        null,
    );

    const handleSelect = useCallback((id: string) => {
        setSelectedCategory(id);
    }, []);

    return (
        <div className="mx-auto max-w-2xl space-y-6 p-4 pb-24">
            <DashboardHeader
                icon={GraduationCap}
                title="Zapisz się na kurs"
                description="Wybierz kategorię prawa jazdy, która Cię interesuje"
            />

            <NoticeBox
                variant="warning"
                title="Jeden kurs na raz"
                description="W jednym momencie możesz być zapisany wyłącznie na jeden kurs prawa jazdy. Nowy kurs możesz rozpocząć po zdaniu egzaminu państwowego."
            />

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
                        href={`wyszukiwarka/szkoly?category=${selectedCategory}`}
                    >
                        Szukaj szkół jazdy
                        <ArrowRight className="size-4" aria-hidden="true" />
                    </Link>
                </Button>
            </div>
        </div>
    );
}
