import type { LucideIcon } from 'lucide-react';

import type { BgIconColor } from '@/components/BgIcon';
import type { BadgeVariant } from '@/components/ui/badge';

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
    badgeVariant: BadgeVariant;
    detailsHref: (postUuid: string) => string;
}
