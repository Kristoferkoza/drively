import Link from 'next/link';

import {
    ArrowRight,
    CheckCircle2,
    CircleDot,
    Clock3,
    type LucideIcon,
} from 'lucide-react';

import { IconText } from '@/components/IconText';
import { Badge, type BadgeVariant } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';

import type {
    LearnerJourneyChecklistItem,
    LearnerJourneyChecklistItemStatus,
    LearnerJourneyChecklistSummary,
} from './learnerJourneyData';

interface LearnerJourneyChecklistPanelProps {
    items: LearnerJourneyChecklistItem[];
    summary: LearnerJourneyChecklistSummary;
}

interface LearnerJourneyChecklistStatusMeta {
    badgeVariant: BadgeVariant;
    icon: LucideIcon;
    label: string;
}

const getChecklistStatusMeta = (
    status: LearnerJourneyChecklistItemStatus,
): LearnerJourneyChecklistStatusMeta => {
    switch (status) {
        case 'completed':
            return {
                badgeVariant: 'success',
                icon: CheckCircle2,
                label: 'Za Tobą',
            };
        case 'active':
            return {
                badgeVariant: 'primary',
                icon: CircleDot,
                label: 'Teraz',
            };
        case 'upcoming':
            return {
                badgeVariant: 'default',
                icon: Clock3,
                label: 'Później',
            };
    }
};

export const LearnerJourneyChecklistPanel = ({
    items,
    summary,
}: LearnerJourneyChecklistPanelProps) => {
    return (
        <Card>
            <CardHeader className="space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="primary">Checklista ścieżki</Badge>
                    <Badge variant="default">
                        {summary.completedCount}/{summary.totalCount} kroków
                    </Badge>
                </div>
                <div className="space-y-2">
                    <h2 className="text-xl font-bold">
                        Co musisz odhaczyć przed kolejnym etapem?
                    </h2>
                    <p className="text-muted-foreground max-w-4xl text-sm">
                        Checklista bazuje na zapisanych preferencjach i aktywnym
                        etapie ścieżki. Nie zastępuje jeszcze danych z kursu,
                        ale daje jeden spójny punkt kontroli przed testami
                        manualnymi Strefy Kierowcy.
                    </p>
                </div>
                <div className="rounded-xl border bg-muted/40 p-4">
                    <p className="text-muted-foreground text-xs">
                        Najbliższy krok
                    </p>
                    <p className="mt-1 font-bold">
                        {summary.activeItemTitle}
                    </p>
                </div>
            </CardHeader>
            <CardContent className="space-y-3">
                {items.map((item) => {
                    const statusMeta = getChecklistStatusMeta(item.status);
                    const StatusIcon = statusMeta.icon;

                    return (
                        <div
                            key={item.id}
                            className="grid gap-3 rounded-xl border bg-background/80 p-4 md:grid-cols-[1fr_auto] md:items-center"
                        >
                            <IconText
                                icon={StatusIcon}
                                align="start"
                                iconTone="primary"
                                className="gap-3"
                            >
                                <div className="min-w-0 space-y-2">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <h3 className="font-bold">
                                            {item.title}
                                        </h3>
                                        <Badge
                                            variant={statusMeta.badgeVariant}
                                            icon={StatusIcon}
                                        >
                                            {statusMeta.label}
                                        </Badge>
                                    </div>
                                    <p className="text-muted-foreground text-sm">
                                        {item.description}
                                    </p>
                                </div>
                            </IconText>
                            <Button asChild size="sm" variant="outline">
                                <Link href={item.action.href}>
                                    {item.action.label}
                                    <ArrowRight
                                        className="size-4 shrink-0"
                                        aria-hidden="true"
                                    />
                                </Link>
                            </Button>
                        </div>
                    );
                })}
            </CardContent>
        </Card>
    );
};
