import type { Metadata } from 'next';

import { DashboardHeader } from '@/components/DashboardHeader';
import { SectionHeader } from '@/components/SectionHeader';

import { getPaymentAccessSummary } from '@/lib/payments';
import { getTheoryDashboardPath } from '@/lib/routes';

import { TheoryAccessCard } from '../components/payments/TheoryAccessCard';
import {
    getTheoryLicenseCategories,
    resolveTheoryLicenseCategoryCodeFromSearchParams,
} from '../lib/license-categories';
import { getMistakeQuestions } from '../lib/mistakes';
import { MistakesQuizClient } from './MistakesQuizClient';

export const metadata: Metadata = {
    title: 'Twoje błędy',
    description:
        'Rozwiąż ponownie pytania teoretyczne, w których ostatnio wystąpił błąd',
};

interface TheoryMistakesPageProps {
    searchParams: Promise<Record<string, string | string[] | undefined>>;
}

const TheoryMistakesPage = async ({
    searchParams,
}: TheoryMistakesPageProps) => {
    const resolvedSearchParams = await searchParams;
    const [licenseCategories, paymentAccess] = await Promise.all([
        getTheoryLicenseCategories(),
        getPaymentAccessSummary(),
    ]);
    const selectedLicenseCategoryCode =
        resolveTheoryLicenseCategoryCodeFromSearchParams(
            resolvedSearchParams,
            licenseCategories,
        );

    // Paid mode: without theory access the backend answers 403, which the fetch
    // would flatten into an empty quiz. Show the paywall instead of a misleading
    // "no mistakes" state (mirrors mobile PracticeScreen).
    if (!paymentAccess.theory.hasTheoryAccess) {
        return (
            <div className="space-y-6">
                <DashboardHeader
                    title="Twoje błędy"
                    description="Rozwiąż ponownie pytania, w których ostatnio wystąpił błąd"
                    backLinkHref={getTheoryDashboardPath(
                        selectedLicenseCategoryCode,
                    )}
                    backLinkText="Wróć do teorii"
                />
                <TheoryAccessCard access={paymentAccess.theory} />
            </div>
        );
    }

    const mistakes = await getMistakeQuestions(selectedLicenseCategoryCode);

    return (
        <div className="space-y-6">
            <DashboardHeader
                title="Twoje błędy"
                description="Rozwiąż ponownie pytania, w których ostatnio wystąpił błąd"
                backLinkHref={getTheoryDashboardPath(
                    selectedLicenseCategoryCode,
                )}
                backLinkText="Wróć do teorii"
            />

            <section className="space-y-3">
                <SectionHeader
                    label={
                        mistakes.length > 0
                            ? `Quiz z błędów (${mistakes.length})`
                            : 'Quiz z błędów'
                    }
                />
                <MistakesQuizClient
                    key={selectedLicenseCategoryCode}
                    initialMistakes={mistakes}
                    licenseCategoryCode={selectedLicenseCategoryCode}
                />
            </section>
        </div>
    );
};

export default TheoryMistakesPage;
