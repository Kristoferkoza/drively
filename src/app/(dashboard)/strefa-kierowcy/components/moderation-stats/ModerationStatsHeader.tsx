import Link from 'next/link';

import { BarChart3 } from 'lucide-react';

import { Button } from '@/components/ui/button';

import { driverZoneRoutes } from '@/lib/routes';

export const ModerationStatsHeader = () => (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1">
            <div className="flex items-center gap-2">
                <BarChart3
                    className="text-muted-foreground size-5 shrink-0"
                    aria-hidden="true"
                />
                <h2 id="driver-zone-stats-title" className="text-lg font-bold">
                    Statystyki moderacji
                </h2>
            </div>
            <p className="text-muted-foreground text-sm">
                Szybki podgląd obciążenia kolejki, jakości zgłoszeń i czasu
                reakcji moderatorów.
            </p>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
            <Button
                asChild
                variant="outline"
                size="sm"
                className="w-full sm:w-auto"
            >
                <Link href={driverZoneRoutes.moderationSubmissions.format()}>
                    Zgłoszenia do publikacji
                </Link>
            </Button>
            <Button
                asChild
                variant="outline"
                size="sm"
                className="w-full sm:w-auto"
            >
                <Link href={driverZoneRoutes.moderationReports.format()}>
                    Zgłoszenia treści
                </Link>
            </Button>
        </div>
    </div>
);
