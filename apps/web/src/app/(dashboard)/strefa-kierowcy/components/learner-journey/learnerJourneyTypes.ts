import type { LucideIcon } from 'lucide-react';

import type { BgIconColor } from '@/components/BgIcon';

interface LearnerJourneyAction {
    label: string;
    href: string;
}

export interface LearnerJourneyStep {
    id: string;
    order: string;
    stage: string;
    title: string;
    description: string;
    checklist: string[];
    primaryAction: LearnerJourneyAction;
    secondaryAction?: LearnerJourneyAction;
    icon: LucideIcon;
    color: BgIconColor;
}

export type LearnerJourneyStepStatus = 'completed' | 'active' | 'upcoming';
