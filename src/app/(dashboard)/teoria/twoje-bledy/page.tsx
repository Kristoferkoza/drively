import type { Metadata } from 'next';

import { AlertCircle } from 'lucide-react';

import { DashboardHeader } from '@/components/DashboardHeader';
import { SectionHeader } from '@/components/SectionHeader';

import { TheoryLicenseCategorySelect } from '../components/TheoryLicenseCategorySelect';
import {
    getTheoryLicenseCategories,
    resolveTheoryLicenseCategoryCodeFromSearchParams,
} from '../lib/license-categories';

import { getMistakeQuestions } from '../lib/mistakes';
import { MistakesQuizClient } from './MistakesQuizClient';

export const metadata: Metadata = {
    title: 'Twoje błędy',
    description:
        'Rozwiąż ponownie pytania teoretyczne, w których ostatnio popełniłeś błąd',
};

interface TheoryMistakesPageProps {
    searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function TheoryMistakesPage({
    searchParams,
}: TheoryMistakesPageProps) {
    const resolvedSearchParams = await searchParams;
    const licenseCategories = await getTheoryLicenseCategories();
    const selectedLicenseCategoryCode =
        resolveTheoryLicenseCategoryCodeFromSearchParams(
            resolvedSearchParams,
            licenseCategories,
        );
    const mistakes = await getMistakeQuestions(selectedLicenseCategoryCode);

    return (
        <div className="space-y-6">
            <DashboardHeader
                icon={AlertCircle}
                iconColor="red"
                title="Twoje błędy"
                description="Rozwiąż ponownie pytania, w których ostatnio popełniłeś błąd"
                backLinkHref={`/teoria?licenseCategory=${selectedLicenseCategoryCode}`}
                backLinkText="Wróć do teorii"
            />

            <TheoryLicenseCategorySelect
                licenseCategories={licenseCategories}
                selectedLicenseCategoryCode={selectedLicenseCategoryCode}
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
}
