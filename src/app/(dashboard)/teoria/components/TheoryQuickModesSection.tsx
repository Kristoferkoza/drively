'use client';

import { getQuickModesConfig } from '../lib/config';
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

    const quickModes = getQuickModesConfig({
        mistakesCount,
        onStartMockExam: handleStartMockExam,
        onStartQuickReview: handleStartQuickReview,
        onStartMistakesPractice: handleStartMistakesPractice,
    });

    return (
        <div className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
            {quickModes.map((mode) => (
                <QuickModeCard
                    key={mode.key}
                    title={mode.title}
                    description={mode.description}
                    icon={mode.icon}
                    accent={mode.accent}
                    onClick={mode.onClick}
                    disabled={mode.disabled}
                    badgeCount={mode.badgeCount}
                />
            ))}
        </div>
    );
};
