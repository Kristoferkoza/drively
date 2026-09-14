import { CheckCircle2, CircleDot, Clock3, type LucideIcon } from 'lucide-react';

import type { BadgeVariant } from '@/components/ui/badge';

import type { LearnerJourneyStepStatus } from './learner-journey-types';

interface LearnerJourneyStatusMeta {
    badgeVariant: BadgeVariant;
    icon: LucideIcon;
    // The step card and the checklist panel name the same status differently.
    stepLabel: string;
    checklistLabel: string;
}

// A Map (not a Record with a dynamic bracket lookup) so reading by status does
// not trip the object-injection lint rule.
const learnerJourneyStatusMeta = new Map<
    LearnerJourneyStepStatus,
    LearnerJourneyStatusMeta
>([
    [
        'completed',
        {
            badgeVariant: 'success',
            icon: CheckCircle2,
            stepLabel: 'Zrobione',
            checklistLabel: 'Za Tobą',
        },
    ],
    [
        'active',
        {
            badgeVariant: 'primary',
            icon: CircleDot,
            stepLabel: 'Teraz',
            checklistLabel: 'Teraz',
        },
    ],
    [
        'upcoming',
        {
            badgeVariant: 'default',
            icon: Clock3,
            stepLabel: 'Następne',
            checklistLabel: 'Później',
        },
    ],
]);

const fallbackStatusMeta: LearnerJourneyStatusMeta = {
    badgeVariant: 'default',
    icon: Clock3,
    stepLabel: 'Następne',
    checklistLabel: 'Później',
};

// Shared badge colour and icon for each learner-journey status; both the step
// card and the checklist panel read from here instead of duplicating the switch.
export const getLearnerJourneyStatusMeta = (
    status: LearnerJourneyStepStatus,
): LearnerJourneyStatusMeta =>
    learnerJourneyStatusMeta.get(status) ?? fallbackStatusMeta;
