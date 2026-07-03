import {
    Clock3,
    FileWarning,
    Inbox,
    MessageSquareWarning,
    type LucideIcon,
} from 'lucide-react';

import { formatDate } from '@/lib/formatters/date';
import { formatCountPl } from '@/utils/pluralizePl';

import type { DriverZoneModerationStats } from '../../lib/schemas';

export interface ModerationPrimaryStatItem {
    label: string;
    value: string;
    description: string;
    icon: LucideIcon;
}

export const formatModerationCount = (value: number): string =>
    value.toLocaleString('pl-PL');

export const formatModerationReviewTime = (value: number | null): string => {
    if (value === null) return 'Brak danych';
    if (value < 1) return 'poniżej 1 h';

    // Powyzej dwoch dob godziny przestaja byc czytelne ("586,1 h") - pokazuj dni.
    if (value >= 48) {
        return formatCountPl(Math.round(value / 24), {
            one: 'dzień',
            few: 'dni',
            many: 'dni',
        });
    }

    return `${value.toLocaleString('pl-PL')} h`;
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
        description: 'Nowe zgłoszenia autorów',
        icon: Inbox,
    },
    {
        label: 'Zgłoszone treści',
        value: formatModerationCount(stats.reportedPostsCount),
        description: `${formatModerationCount(stats.openReportsCount)} otwartych zgłoszeń`,
        icon: MessageSquareWarning,
    },
    {
        label: 'Wymaga poprawek',
        value: formatModerationCount(stats.changesRequestedCount),
        description: 'Zgłoszenia oddane autorom',
        icon: FileWarning,
    },
    {
        label: 'Śr. czas decyzji',
        value: formatModerationReviewTime(stats.averageReviewHours),
        description: 'Na podstawie ostatnich 30 dni',
        icon: Clock3,
    },
];
