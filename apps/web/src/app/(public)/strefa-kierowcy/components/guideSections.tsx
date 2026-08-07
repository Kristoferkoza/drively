import Link from 'next/link';

import { ClipboardList } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

import type { BgIconColor } from '@/components/BgIcon';
import { IconText } from '@/components/IconText';
import { Button } from '@/components/ui/button';

import { DriverZoneGuideCard } from '@/app/(dashboard)/strefa-kierowcy/components/DriverZoneGuideCard';
import { DriverZoneSection } from '@/app/(dashboard)/strefa-kierowcy/components/DriverZoneSection';
import type { DriverZonePost } from '@/app/(dashboard)/strefa-kierowcy/lib/schemas';
import { getDriverZoneSectionByKind } from '@/app/(dashboard)/strefa-kierowcy/lib/utils';
import { appendQueryString, driverZoneRoutes } from '@/lib/routes';

// The three public guides (exam, formalities, after passing) are the same page
// with different copy. These are the parts they share; the words stay at the
// call site, because that is the only thing that ever differs between them.

export interface GuideShortcut {
    title: string;
    description: string;
    href: string;
    icon: LucideIcon;
    color: BgIconColor;
    badge: string;
}

export const createGuideMaterialHref = (params: Record<string, string>) =>
    appendQueryString(
        driverZoneRoutes.educationalMaterials.format(),
        new URLSearchParams(params),
    );

export const createGuideLegalHref = (params: Record<string, string>) =>
    appendQueryString(
        driverZoneRoutes.legalUpdates.format(),
        new URLSearchParams(params),
    );

interface GuideLegalUpdatesSectionProps {
    title: string;
    description: string;
    legalUpdates: DriverZonePost[];
    legalUpdatesHref: string;
    showPersonalActions?: boolean;
}

export const GuideLegalUpdatesSection = ({
    title,
    description,
    legalUpdates,
    legalUpdatesHref,
    showPersonalActions,
}: GuideLegalUpdatesSectionProps) => {
    if (legalUpdates.length === 0) {
        return null;
    }

    return (
        <section className="space-y-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="space-y-1">
                    <h2 className="text-xl font-bold">{title}</h2>
                    <p className="text-muted-foreground max-w-3xl text-sm">
                        {description}
                    </p>
                </div>
                <Button
                    asChild
                    size="sm"
                    variant="outline"
                    className="sm:w-auto"
                >
                    <Link href={legalUpdatesHref}>Zobacz wszystkie</Link>
                </Button>
            </div>
            <DriverZoneSection
                showPersonalActions={showPersonalActions}
                section={getDriverZoneSectionByKind('LEGAL_UPDATE')}
                posts={legalUpdates}
                showHeader={false}
            />
        </section>
    );
};

interface GuideShortcutsSectionProps {
    title: string;
    description: string;
    shortcuts: GuideShortcut[];
}

export const GuideShortcutsSection = ({
    title,
    description,
    shortcuts,
}: GuideShortcutsSectionProps) => (
    <section className="space-y-4">
        <div className="space-y-1">
            <h2 className="text-xl font-bold">{title}</h2>
            <p className="text-muted-foreground max-w-3xl text-sm">
                {description}
            </p>
        </div>
        <div className="grid gap-4 lg:grid-cols-2">
            {shortcuts.map((shortcut) => (
                <DriverZoneGuideCard
                    key={shortcut.title}
                    title={shortcut.title}
                    description={shortcut.description}
                    href={shortcut.href}
                    icon={shortcut.icon}
                    color={shortcut.color}
                    badge={shortcut.badge}
                />
            ))}
        </div>
    </section>
);

interface GuideUsageNoticeProps {
    title: string;
    description: string;
}

export const GuideUsageNotice = ({
    title,
    description,
}: GuideUsageNoticeProps) => (
    <section className="rounded-md border p-4">
        <IconText
            icon={ClipboardList}
            align="start"
            iconTone="primary"
            className="gap-3"
        >
            <div className="space-y-1">
                <h2 className="font-bold">{title}</h2>
                <p className="text-muted-foreground text-sm">{description}</p>
            </div>
        </IconText>
    </section>
);
