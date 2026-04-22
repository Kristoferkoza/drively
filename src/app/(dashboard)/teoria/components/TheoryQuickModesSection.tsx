'use client';

import { AlertCircle, ClipboardList, Zap } from 'lucide-react';

import { QuickModeCard } from './QuickModeCard';

interface TheoryQuickModesSectionProps {
    mistakesCount: number;
}

export const TheoryQuickModesSection = ({
    mistakesCount,
}: TheoryQuickModesSectionProps) => {
    const handleStartMockExam = () => {
        console.log('Start mock exam');
    };

    const handleStartQuickReview = () => {
        console.log('Start quick review');
    };

    const handleStartMistakesPractice = () => {
        console.log('Start mistakes practice');
    };

    return (
        <section className="flex flex-wrap gap-3">
            <QuickModeCard
                title="Egzamin próbny"
                description="32 pytania · 25 min · warunki WORD"
                icon={ClipboardList}
                accent="primary"
                onClick={handleStartMockExam}
                className="w-full flex-1"
            />
            <div className="flex w-full flex-wrap gap-3">
                <QuickModeCard
                    title="Szybka powtórka"
                    description="5 losowych pytań · ok. 2 minuty"
                    icon={Zap}
                    accent="secondary"
                    onClick={handleStartQuickReview}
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
                    onClick={handleStartMistakesPractice}
                    className="w-full min-w-50 flex-1"
                    disabled={mistakesCount === 0}
                    badgeCount={mistakesCount}
                />
            </div>
        </section>
    );
};
