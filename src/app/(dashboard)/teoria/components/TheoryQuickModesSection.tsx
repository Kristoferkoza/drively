'use client';

import { useRouter } from 'next/navigation';

import { AlertCircle, ClipboardList, Zap } from 'lucide-react';

import { theoryRoutes } from '@/lib/routes';

import { getTheoryHrefWithLicenseCategory } from '../lib/license-category-url';
import { QuickModeCard } from './QuickModeCard';

interface TheoryQuickModesSectionProps {
    mistakesCount: number;
    licenseCategoryCode: string;
}

export const TheoryQuickModesSection = ({
    mistakesCount,
    licenseCategoryCode,
}: TheoryQuickModesSectionProps) => {
    const router = useRouter();

    return (
        <section className="flex flex-wrap gap-3">
            <QuickModeCard
                title="Egzamin próbny"
                description="32 pytania · 25 min · warunki WORD"
                icon={ClipboardList}
                accent="primary"
                onClick={() =>
                    router.push(
                        getTheoryHrefWithLicenseCategory(
                            theoryRoutes.exam.format(),
                            licenseCategoryCode,
                        ),
                    )
                }
                className="w-full flex-1"
            />

            <div className="flex w-full flex-wrap gap-3">
                <QuickModeCard
                    title="Szybka powtórka"
                    description="5 losowych pytań · ok. 2 minuty"
                    icon={Zap}
                    accent="secondary"
                    onClick={() =>
                        router.push(
                            getTheoryHrefWithLicenseCategory(
                                theoryRoutes.quickReview.format(),
                                licenseCategoryCode,
                            ),
                        )
                    }
                    className="w-full min-w-50 flex-1"
                />

                <QuickModeCard
                    title="Twoje błędy"
                    description={
                        mistakesCount > 0
                            ? `Powtórz ${mistakesCount} pytań, w których się myliłeś`
                            : 'Brak błędów do powtórzenia'
                    }
                    icon={AlertCircle}
                    accent="destructive"
                    onClick={() =>
                        router.push(
                            getTheoryHrefWithLicenseCategory(
                                theoryRoutes.mistakes.format(),
                                licenseCategoryCode,
                            ),
                        )
                    }
                    className="w-full min-w-50 flex-1"
                    disabled={mistakesCount === 0}
                    badgeCount={mistakesCount}
                />
            </div>
        </section>
    );
};
