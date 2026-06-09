import Link from 'next/link';

import {
    AlertTriangle,
    BarChart3,
    CheckCircle2,
    Clock3,
    FileWarning,
    Inbox,
    MessageSquareWarning,
} from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import { formatDate } from '@/lib/formatters/date';
import { driverZoneRoutes } from '@/lib/routes';

import type { DriverZoneModerationStats as DriverZoneModerationStatsData } from '../lib/schemas';

interface DriverZoneModerationStatsProps {
    stats: DriverZoneModerationStatsData;
}

const formatCount = (value: number): string => value.toLocaleString('pl-PL');

const formatReviewTime = (value: number | null): string => {
    if (value === null) return 'Brak danych';
    if (value < 1) return 'poniżej 1 h';

    return `${value.toLocaleString('pl-PL')} h`;
};

export const DriverZoneModerationStats = ({
    stats,
}: DriverZoneModerationStatsProps) => {
    const oldestPendingDate = stats.oldestPendingSubmissionCreatedAt
        ? formatDate(stats.oldestPendingSubmissionCreatedAt)
        : 'Brak oczekujących zgłoszeń';

    const primaryStats = [
        {
            label: 'Do publikacji',
            value: formatCount(stats.pendingSubmissionsCount),
            description: 'Nowe zgłoszenia autorów',
            icon: Inbox,
        },
        {
            label: 'Zgłoszone treści',
            value: formatCount(stats.reportedPostsCount),
            description: `${formatCount(stats.openReportsCount)} otwartych zgłoszeń`,
            icon: MessageSquareWarning,
        },
        {
            label: 'Wymaga poprawek',
            value: formatCount(stats.changesRequestedCount),
            description: 'Zgłoszenia oddane autorom',
            icon: FileWarning,
        },
        {
            label: 'Śr. czas decyzji',
            value: formatReviewTime(stats.averageReviewHours),
            description: 'Na podstawie ostatnich 30 dni',
            icon: Clock3,
        },
    ];

    return (
        <section
            className="space-y-4"
            aria-labelledby="driver-zone-stats-title"
        >
            <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1">
                    <div className="flex items-center gap-2">
                        <BarChart3
                            className="text-muted-foreground size-5 shrink-0"
                            aria-hidden="true"
                        />
                        <h2
                            id="driver-zone-stats-title"
                            className="text-lg font-bold"
                        >
                            Statystyki moderacji
                        </h2>
                    </div>
                    <p className="text-muted-foreground text-sm">
                        Szybki podgląd obciążenia kolejki, jakości zgłoszeń i
                        czasu reakcji moderatorów.
                    </p>
                </div>
                <div className="flex flex-wrap gap-2">
                    <Button asChild variant="outline" size="sm">
                        <Link
                            href={driverZoneRoutes.moderationSubmissions.format()}
                        >
                            Zgłoszenia do publikacji
                        </Link>
                    </Button>
                    <Button asChild variant="outline" size="sm">
                        <Link
                            href={driverZoneRoutes.moderationReports.format()}
                        >
                            Zgłoszenia treści
                        </Link>
                    </Button>
                </div>
            </div>

            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
                {primaryStats.map((item) => {
                    const Icon = item.icon;

                    return (
                        <Card key={item.label}>
                            <CardContent className="flex items-start gap-3 p-4">
                                <div className="bg-muted rounded-lg p-2">
                                    <Icon
                                        className="text-muted-foreground size-5"
                                        aria-hidden="true"
                                    />
                                </div>
                                <div className="min-w-0 space-y-1">
                                    <p className="text-muted-foreground text-sm">
                                        {item.label}
                                    </p>
                                    <p className="text-2xl font-bold">
                                        {item.value}
                                    </p>
                                    <p className="text-muted-foreground text-xs">
                                        {item.description}
                                    </p>
                                </div>
                            </CardContent>
                        </Card>
                    );
                })}
            </div>

            <div className="grid gap-4 lg:grid-cols-3">
                <Card>
                    <CardHeader>
                        <CardTitle className="text-base">
                            Decyzje z ostatnich 7 dni
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="grid gap-3 text-sm sm:grid-cols-3 lg:grid-cols-1">
                        <div className="rounded-lg border p-3">
                            <p className="text-muted-foreground">
                                Opublikowano
                            </p>
                            <p className="text-xl font-bold">
                                {formatCount(stats.publishedLast7DaysCount)}
                            </p>
                        </div>
                        <div className="rounded-lg border p-3">
                            <p className="text-muted-foreground">Odrzucono</p>
                            <p className="text-xl font-bold">
                                {formatCount(stats.rejectedLast7DaysCount)}
                            </p>
                        </div>
                        <div className="rounded-lg border p-3">
                            <p className="text-muted-foreground">
                                Zarchiwizowano
                            </p>
                            <p className="text-xl font-bold">
                                {formatCount(stats.archivedLast7DaysCount)}
                            </p>
                        </div>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle className="text-base">
                            Oczekujące według typu
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3 text-sm">
                        {stats.pendingByKind.map((item) => (
                            <div
                                key={item.value}
                                className="flex items-center justify-between gap-3 rounded-lg border p-3"
                            >
                                <span>{item.label}</span>
                                <Badge
                                    variant={
                                        item.count > 0 ? 'pending' : 'secondary'
                                    }
                                >
                                    {formatCount(item.count)}
                                </Badge>
                            </div>
                        ))}
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle className="text-base">
                            Sygnały wymagające uwagi
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4 text-sm">
                        <div className="space-y-1 rounded-lg border p-3">
                            <div className="flex items-center gap-2">
                                <AlertTriangle
                                    className="text-muted-foreground size-4"
                                    aria-hidden="true"
                                />
                                <p className="font-bold">
                                    Najstarsze oczekujące
                                </p>
                            </div>
                            <p className="text-muted-foreground">
                                {oldestPendingDate}
                            </p>
                        </div>

                        {stats.mostReportedPost ? (
                            <div className="space-y-2 rounded-lg border p-3">
                                <div className="flex flex-wrap items-center gap-2">
                                    <Badge variant="warning">
                                        {formatCount(
                                            stats.mostReportedPost.reportCount,
                                        )}{' '}
                                        zgł.
                                    </Badge>
                                    <Badge variant="secondary">
                                        {stats.mostReportedPost.kindLabel}
                                    </Badge>
                                </div>
                                <p className="font-bold">
                                    {stats.mostReportedPost.title}
                                </p>
                            </div>
                        ) : (
                            <div className="space-y-1 rounded-lg border p-3">
                                <div className="flex items-center gap-2">
                                    <CheckCircle2
                                        className="text-muted-foreground size-4"
                                        aria-hidden="true"
                                    />
                                    <p className="font-bold">
                                        Brak otwartych zgłoszeń
                                    </p>
                                </div>
                                <p className="text-muted-foreground">
                                    Aktualnie nie ma treści zgłoszonych przez
                                    użytkowników.
                                </p>
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>

            {stats.rejectionReasons.length > 0 && (
                <Card>
                    <CardHeader>
                        <CardTitle className="text-base">
                            Najczęstsze powody odrzuceń z ostatnich 30 dni
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="flex flex-wrap gap-2">
                        {stats.rejectionReasons.map((item) => (
                            <Badge key={item.value} variant="destructive">
                                {item.label}: {formatCount(item.count)}
                            </Badge>
                        ))}
                    </CardContent>
                </Card>
            )}
        </section>
    );
};
