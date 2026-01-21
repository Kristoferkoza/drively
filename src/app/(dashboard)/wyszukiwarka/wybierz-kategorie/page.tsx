'use client';

import { useCallback, useState } from 'react';
import { useRouter } from 'next/navigation';

import { AlertCircle, ArrowRight, GraduationCap } from 'lucide-react';

import { SelectCard } from '@/components/SelectCard';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

import { licenseCategories } from './lib/constants';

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
            {/* Header */}
            <div className="space-y-2">
                <div className="flex items-center gap-3">
                    <div className="bg-primary/10 flex size-10 items-center justify-center rounded-xl">
                        <GraduationCap
                            className="text-primary size-5"
                            aria-hidden="true"
                        />
                    </div>
                    <h1 className="text-foreground text-xl font-bold">
                        Zapisz się na kurs
                    </h1>
                </div>
                <p className="text-muted-foreground">
                    Wybierz kategorię prawa jazdy, która Cię interesuje
                </p>
            </div>

            {/* Course limit banner */}
            <div className="bg-warning/10 border-warning/30 flex items-start gap-3 rounded-xl border p-4">
                <AlertCircle className="text-warning mt-0.5 h-5 w-5 shrink-0" />
                <div>
                    <p className="text-foreground text-sm font-medium">
                        Jeden kurs na raz
                    </p>
                    <p className="text-muted-foreground mt-0.5 text-sm">
                        W jednym momencie możesz być zapisany wyłącznie na jeden
                        kurs prawa jazdy. Nowy kurs możesz rozpocząć po zdaniu
                        egzaminu państwowego.
                    </p>
                </div>
            </div>

            {/* Categories list */}
            <div className="space-y-3">
                <h2 className="text-muted-foreground text-sm font-bold uppercase">
                    Dostępne kategorie
                </h2>

                <div className="space-y-2">
                    {licenseCategories.map(
                        ({ id, name, description, icon, minAge }) => (
                            <SelectCard
                                key={id}
                                selected={selectedCategory === id}
                                accent="primary"
                                title={name}
                                description={description}
                                icon={icon}
                                onSelect={() => handleSelect(id)}
                                titleSuffix={<Badge>od {minAge} lat</Badge>}
                            />
                        ),
                    )}
                </div>
            </div>

            {/* Continue button - fixed on mobile */}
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
