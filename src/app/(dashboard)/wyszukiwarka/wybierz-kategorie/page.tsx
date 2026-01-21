'use client';

import { useCallback, useState } from 'react';
import { useRouter } from 'next/navigation';

import { ArrowRight, GraduationCap } from 'lucide-react';

import { DashboardHeader } from '@/components/DashboardHeader';
import { NoticeBox } from '@/components/NoticeBox';
import { Button } from '@/components/ui/button';

import { AvailableCategories } from './components/AvailableCategories';

export default function CourseCategorySelectPage() {
    const router = useRouter();
    const [selectedCategory, setSelectedCategory] = useState<string | null>(
        null,
    );

    const handleSelect = useCallback((id: string) => {
        setSelectedCategory(id);
    }, []);

    const handleContinue = useCallback(() => {
        if (!selectedCategory) return;

        router.push(
            `/wyszukiwarka/szkoly?category=${encodeURIComponent(selectedCategory)}`,
        );
    }, [router, selectedCategory]);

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
                <Button
                    className="w-full"
                    disabled={!selectedCategory}
                    onClick={handleContinue}
                >
                    Szukaj szkół jazdy
                    <ArrowRight className="size-4" aria-hidden="true" />
                </Button>
            </div>
        </div>
    );
}
