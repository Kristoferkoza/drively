import type { Metadata } from 'next';

import { AlertCircle } from 'lucide-react';

import { DashboardHeader } from '@/components/DashboardHeader';
import { SectionHeader } from '@/components/SectionHeader';

import { getMistakeQuestions } from '../lib/mistakes';
import { MistakesQuizClient } from './MistakesQuizClient';

export const metadata: Metadata = {
    title: 'Twoje błędy',
    description:
        'Rozwiąż ponownie pytania teoretyczne, w których ostatnio popełniłeś błąd',
};

export default async function TheoryMistakesPage() {
    const mistakes = await getMistakeQuestions();

    return (
        <div className="space-y-6">
            <DashboardHeader
                icon={AlertCircle}
                iconColor="red"
                title="Twoje błędy"
                description="Rozwiąż ponownie pytania, w których ostatnio popełniłeś błąd"
                backLinkHref="/teoria"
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
                <MistakesQuizClient initialMistakes={mistakes} />
            </section>
        </div>
    );
}
