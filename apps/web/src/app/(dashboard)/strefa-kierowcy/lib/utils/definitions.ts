import type { LucideIcon } from 'lucide-react';

import type { BgIconColor } from '@/components/BgIcon';

import type { DriverZonePostKind } from '../schemas';

export interface DriverZoneSectionDefinition {
    kind: DriverZonePostKind;
    title: string;
    description: string;
    detailsDescription: string;
    icon: LucideIcon;
    color: BgIconColor;
    href: string;
    actionLabel: string;
    emptyTitle: string;
    emptyDescription: string;
}

export interface DriverZoneTopicDefinition {
    id: string;
    title: string;
    description: string;
    icon: LucideIcon;
    color: BgIconColor;
    href: string;
    actionLabel: string;
}
