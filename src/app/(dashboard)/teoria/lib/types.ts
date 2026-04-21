import type { LucideIcon } from 'lucide-react';

export type AccentVariants = 'primary' | 'secondary' | 'destructive';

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
