'use client';

import { useRouter } from 'next/navigation';

import { AlertCircle, ClipboardList, Zap } from 'lucide-react';

import type { PaymentAccessSummary } from '@/lib/payments/schemas';
import { theoryRoutes } from '@/lib/routes';

import { getTheoryHrefWithLicenseCategory } from '../lib/license-category-url';
import { QuickModeCard } from './QuickModeCard';

interface TheoryQuickModesSectionProps {
    mistakesCount: number;
    licenseCategoryCode: string;
    access: PaymentAccessSummary['theory'];
}

export const TheoryQuickModesSection = ({
    mistakesCount,
    licenseCategoryCode,
    access,
}: TheoryQuickModesSectionProps) => {
    const router = useRouter();
    const hasTheoryAccess = access.hasTheoryAccess;
    const canCreateExamSession = access.canCreateExamSession;
    const paidModeDescription = hasTheoryAccess
        ? '5 losowych pytań · ok. 2 minuty'
        : 'Dostępne po aktywacji subskrypcji teorii';

    return (
        <section className="flex flex-wrap gap-3">
            <QuickModeCard
                title="Egzamin próbny"
                description={
                    canCreateExamSession
                        ? '32 pytania · 25 min · warunki WORD'
                        : 'Darmowy limit na dziś został wykorzystany'
                }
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
                disabled={!canCreateExamSession}
            />

            <div className="flex w-full flex-wrap gap-3">
                <QuickModeCard
                    title="Szybka powtórka"
                    description={paidModeDescription}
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
                    disabled={!hasTheoryAccess}
                />

                <QuickModeCard
                    title="Twoje błędy"
                    description={
                        !hasTheoryAccess
                            ? 'Dostępne po aktywacji subskrypcji teorii'
                            : mistakesCount > 0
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
                    disabled={!hasTheoryAccess || mistakesCount === 0}
                    badgeCount={hasTheoryAccess ? mistakesCount : undefined}
                />
            </div>
        </section>
    );
};
