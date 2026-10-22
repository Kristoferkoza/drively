'use client';

import { useRouter } from 'next/navigation';

import { AlertCircle, Zap } from 'lucide-react';

import { isModuleEnabled } from '@/lib/feature-flags';
import type { PaymentAccessSummary } from '@/lib/payments/schemas';
import { theoryRoutes } from '@/lib/routes';
import { theoryExamFacts } from '@/lib/theory-exam-facts';
import { formatCountPl } from '@/utils/pluralize-pl';

import { getTheoryHrefWithLicenseCategory } from '../lib/license-category-url';
import type { InProgressExam } from '../lib/theory-summary';
import { QuickModeCard } from './QuickModeCard';
import { TheoryExamHeroCard } from './TheoryExamHeroCard';

const QUESTION_FORMS = { one: 'pytanie', few: 'pytania', many: 'pytań' };

const EXAM_FORMAT_LINE = `${formatCountPl(theoryExamFacts.totalQuestions, QUESTION_FORMS)} · ${theoryExamFacts.timeLimitMinutes} min · warunki WORD`;

const LOCKED_DESCRIPTION = isModuleEnabled('marketplace')
    ? 'Dostępne po aktywacji subskrypcji teorii'
    : 'Dostępne z pełnym dostępem od szkoły jazdy';

interface TheoryQuickModesSectionProps {
    mistakesCount: number;
    licenseCategoryCode: string;
    access: PaymentAccessSummary['theory'];
    inProgressExam: InProgressExam | null;
}

export const TheoryQuickModesSection = ({
    mistakesCount,
    licenseCategoryCode,
    access,
    inProgressExam,
}: TheoryQuickModesSectionProps) => {
    const router = useRouter();
    const hasTheoryAccess = access.hasTheoryAccess;
    const canCreateExamSession = access.canCreateExamSession;
    const paidModeDescription = hasTheoryAccess
        ? '5 losowych pytań · ok. 2 minuty'
        : LOCKED_DESCRIPTION;

    return (
        <section className="grid gap-3 lg:grid-cols-2 lg:items-stretch">
            <TheoryExamHeroCard
                href={getTheoryHrefWithLicenseCategory(
                    theoryRoutes.exam.format(),
                    licenseCategoryCode,
                )}
                description={
                    inProgressExam
                        ? 'Egzamin trwa, wrócisz do tego samego pytania'
                        : canCreateExamSession
                          ? EXAM_FORMAT_LINE
                          : 'Darmowy limit na dziś został wykorzystany'
                }
                canStart={canCreateExamSession}
                inProgressExam={inProgressExam}
                canUseAcceleratedExam={access.canUseAcceleratedExam}
                acceleratedUnavailableHint={LOCKED_DESCRIPTION}
            />

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
                <QuickModeCard
                    title="Szybka powtórka"
                    description={paidModeDescription}
                    icon={Zap}
                    accent="success"
                    onClick={() =>
                        router.push(
                            getTheoryHrefWithLicenseCategory(
                                theoryRoutes.quickReview.format(),
                                licenseCategoryCode,
                            ),
                        )
                    }
                    className="h-full"
                    disabled={!hasTheoryAccess}
                />

                <QuickModeCard
                    title="Twoje błędy"
                    description={
                        !hasTheoryAccess
                            ? LOCKED_DESCRIPTION
                            : mistakesCount > 0
                              ? `Powtórz ${formatCountPl(mistakesCount, QUESTION_FORMS)}, w których wystąpił błąd`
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
                    className="h-full"
                    disabled={!hasTheoryAccess || mistakesCount === 0}
                    badgeCount={hasTheoryAccess ? mistakesCount : undefined}
                />
            </div>
        </section>
    );
};
