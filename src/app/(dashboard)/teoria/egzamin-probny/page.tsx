import type { Metadata } from 'next';

import { ClipboardList } from 'lucide-react';

import { DashboardHeader } from '@/components/DashboardHeader';

import { TheoryLicenseCategorySelect } from '../components/TheoryLicenseCategorySelect';
import {
    getTheoryLicenseCategories,
    resolveTheoryLicenseCategoryCodeFromSearchParams,
} from '../lib/license-categories';

import { ExamClient } from './components/ExamClient';

export const metadata: Metadata = {
    title: 'Egzamin próbny',
    description: 'Rozwiąż pełny egzamin próbny w warunkach zbliżonych do WORD',
};

interface ExamSessionPageProps {
    searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function ExamSessionPage({
    searchParams,
}: ExamSessionPageProps) {
    const resolvedSearchParams = await searchParams;
    const licenseCategories = await getTheoryLicenseCategories();
    const selectedLicenseCategoryCode =
        resolveTheoryLicenseCategoryCodeFromSearchParams(
            resolvedSearchParams,
            licenseCategories,
        );

    return (
        <div className="space-y-6">
            <DashboardHeader
                icon={ClipboardList}
                title="Egzamin próbny"
                description="32 pytania · 25 minut · warunki zbliżone do egzaminu"
                backLinkHref={`/teoria?licenseCategory=${selectedLicenseCategoryCode}`}
                backLinkText="Wróć do teorii"
            />

            <TheoryLicenseCategorySelect
                licenseCategories={licenseCategories}
                selectedLicenseCategoryCode={selectedLicenseCategoryCode}
            />

            <ExamClient
                key={selectedLicenseCategoryCode}
                licenseCategoryCode={selectedLicenseCategoryCode}
            />
        </div>
    );
}
