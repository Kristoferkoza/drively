import type { LucideIcon } from 'lucide-react';
import { AlertTriangle, CheckCircle2, CircleHelp, XCircle } from 'lucide-react';

import type { BgIconColor } from '@/components/BgIcon';
import type { BadgeVariant } from '@/components/ui/badge';

import type { QuestionReviewStatus } from './result-review';

interface ReviewStatusMeta {
    label: string;
    icon: LucideIcon;
    iconColor: BgIconColor;
    badgeVariant: BadgeVariant;
    buttonClassName: string;
}

export const getReviewStatusMeta = (
    status: QuestionReviewStatus,
): ReviewStatusMeta => {
    switch (status) {
        case 'correct':
            return {
                label: 'Poprawnie',
                icon: CheckCircle2,
                iconColor: 'green',
                badgeVariant: 'success',
                buttonClassName:
                    'border-green-600/60 bg-green-600/10 text-success-text',
            };

        case 'timed-out':
            return {
                label: 'Czas minął',
                icon: AlertTriangle,
                iconColor: 'yellow',
                badgeVariant: 'warning',
                buttonClassName:
                    'border-yellow-500/40 bg-yellow-500/12 text-warning-text',
            };

        case 'unanswered':
            return {
                label: 'Brak odpowiedzi',
                icon: CircleHelp,
                iconColor: 'gray',
                badgeVariant: 'default',
                buttonClassName: 'border-border bg-muted/30 text-foreground',
            };

        case 'incorrect':
            return {
                label: 'Błąd',
                icon: XCircle,
                iconColor: 'red',
                badgeVariant: 'destructive',
                buttonClassName:
                    'border-red-600/40 bg-red-600/10 text-danger-text',
            };
    }
};
