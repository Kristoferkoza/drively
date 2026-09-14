import { Clock3, FileWarning, Inbox, type LucideIcon } from 'lucide-react';

import { formatDate } from '@/lib/formatters/date';
import { formatNumber, formatPracticeHours } from '@/lib/formatters/number';
import { formatCountPl } from '@/utils/pluralize-pl';

import type { DriverZoneModerationStats } from '../../lib/schemas';

export interface ModerationPrimaryStatItem {
    label: string;
    value: string;
    description: string;
    icon: LucideIcon;
}

export const formatModerationCount = (value: number): string =>
    formatNumber(value);

export const formatModerationReviewTime = (value: number | null): string => {
    if (value === null) return 'Brak danych';
    if (value < 1) return 'poniżej 1 godz.';

    // Past two days an hour count stops being readable ("586,1 godz.") - show days.
    if (value >= 48) {
        return formatCountPl(Math.round(value / 24), {
            one: 'dzień',
            few: 'dni',
            many: 'dni',
        });
    }

    return formatPracticeHours(value);
};

export const getOldestPendingSubmissionLabel = (
    value: DriverZoneModerationStats['oldestPendingSubmissionCreatedAt'],
): string => {
    if (!value) return 'Brak oczekujących zgłoszeń';

    return formatDate(value);
};

export const getModerationPrimaryStats = (
    stats: DriverZoneModerationStats,
): ModerationPrimaryStatItem[] => [
    {
        label: 'Do publikacji',
        value: formatModerationCount(stats.pendingSubmissionsCount),
        description: 'Szkice czekające na przejrzenie',
        icon: Inbox,
    },
    {
        label: 'Wymaga poprawek',
        value: formatModerationCount(stats.changesRequestedCount),
        description: 'Szkice oddane do poprawy',
        icon: FileWarning,
    },
    {
        label: 'Śr. czas decyzji',
        value: formatModerationReviewTime(stats.averageReviewHours),
        // The window is the decision date, not the length being averaged: the
        // tile read "64 dni" under "ostatnich 30 dni", which looks like an
        // error until you know a submission can wait longer than the window.
        description: 'Zgłoszenia rozpatrzone w ostatnich 30 dniach',
        icon: Clock3,
    },
];
