import type { LucideIcon } from 'lucide-react';

import type { BgIconColor } from '@/components/BgIcon';

export interface LearnerJourneyAction {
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

export interface LearnerJourneyMetric {
    label: string;
    value: string;
    description: string;
}

export interface LearnerJourneyStatusItem {
    label: string;
    value: string;
    description: string;
}

export interface LearnerJourneyRecommendedAction extends LearnerJourneyAction {
    description: string;
    tag: string;
}

export type LearnerJourneyRecommendedActions = [
    LearnerJourneyRecommendedAction,
    ...LearnerJourneyRecommendedAction[],
];

export type LearnerJourneyChecklistItemStatus =
    | 'completed'
    | 'active'
    | 'upcoming';

export interface LearnerJourneyChecklistItem {
    id: string;
    title: string;
    description: string;
    status: LearnerJourneyChecklistItemStatus;
    action: LearnerJourneyAction;
}

export interface LearnerJourneyChecklistSummary {
    completedCount: number;
    totalCount: number;
    activeItemTitle: string;
}

export interface LearnerJourneyProfile {
    title: string;
    description: string;
    sourceBadge: string;
    activeStepId: string;
    progressPercent: number;
    statusItems: LearnerJourneyStatusItem[];
    recommendedActions: LearnerJourneyRecommendedActions;
}
