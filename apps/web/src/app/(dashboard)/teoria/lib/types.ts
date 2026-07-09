import type { LucideIcon } from 'lucide-react';

import type { BgIconColor } from '@/components/BgIcon';

// QUICK MODES

export type AccentVariants =
    | 'primary'
    | 'secondary'
    | 'destructive'
    | 'success';

export interface QuickModeCardProps {
    title: string;
    description: string;
    icon: LucideIcon;
    accent: AccentVariants;
    onClick: () => void;
    disabled?: boolean;
    badgeCount?: number;
}

export interface QuickModeCardConfig extends QuickModeCardProps {
    key: string;
}

// THEORY MODULES

export type TheoryModuleId =
    | 'road-signs-and-signals'
    | 'right-of-way'
    | 'speed-and-distance'
    | 'traffic-manoeuvres'
    | 'driver-obligations'
    | 'road-rules'
    | 'driving-technique'
    | 'vehicle-maintenance'
    | 'accident-and-first-aid';

export interface TheoryModule {
    id: TheoryModuleId;
    slug: string;
    category: string;
    order: number;
    name: string;
    description: string;
    icon: LucideIcon;
    iconColor: BgIconColor;

    completedQuestions: number;
    totalQuestions: number;

    tags: string[];
    topics: string[];
}
