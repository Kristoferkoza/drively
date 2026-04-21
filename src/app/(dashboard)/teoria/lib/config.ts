import { AlertCircle, ClipboardList, Zap } from 'lucide-react';

import type { QuickModeCardConfig } from './types';

interface GetQuickModesConfigParams {
    mistakesCount: number;
    onStartMockExam: () => void;
    onStartQuickReview: () => void;
    onStartMistakesPractice: () => void;
}

export const getQuickModesConfig = ({
    mistakesCount,
    onStartMockExam,
    onStartQuickReview,
    onStartMistakesPractice,
}: GetQuickModesConfigParams): QuickModeCardConfig[] => [
    {
        key: 'mock-exam',
        title: 'Egzamin próbny',
        description: '32 pytania · 25 min · warunki WORD',
        icon: ClipboardList,
        accent: 'primary',
        onClick: onStartMockExam,
    },
    {
        key: 'quick-review',
        title: 'Szybka powtórka',
        description: '5 losowych pytań · ok. 2 minuty',
        icon: Zap,
        accent: 'secondary',
        onClick: onStartQuickReview,
    },
    {
        key: 'mistakes',
        title: 'Twoje błędy',
        description:
            mistakesCount > 0
                ? `Powtórz ${mistakesCount} pytań, w których się myliłeś`
                : 'Brak błędów do powtórzenia',
        icon: AlertCircle,
        accent: 'destructive',
        onClick: onStartMistakesPractice,
        disabled: mistakesCount === 0,
        badgeCount: mistakesCount,
    },
];
