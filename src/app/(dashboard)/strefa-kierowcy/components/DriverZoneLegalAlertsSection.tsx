import Link from 'next/link';

import { AlertTriangle, ArrowRight, CalendarClock } from 'lucide-react';

import { BgIcon } from '@/components/BgIcon';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

import { formatDate } from '@/lib/formatters/date';
import { driverZoneRoutes } from '@/lib/routes';

import type { DriverZonePost } from '../lib/schemas';
import { getDriverZonePostDetailsHref } from '../lib/utils';

interface DriverZoneLegalAlertsSectionProps {
    posts: DriverZonePost[];
}

export const DriverZoneLegalAlertsSection = ({
    posts,
}: DriverZoneLegalAlertsSectionProps) => {
    if (posts.length === 0) return null;

    return (
        <section className="space-y-4">
            <div className="flex items-start gap-3">
                <BgIcon icon={AlertTriangle} color="yellow" />
                <div className="space-y-1">
                    <h2 className="text-xl font-bold text-balance">
                        Ważne alerty prawne
                    </h2>
                    <p className="text-muted-foreground text-sm text-balance">
                        Aktualności oznaczone przez redakcję jako wymagające
                        szybkiego sprawdzenia przed kursem, egzaminem albo pracą
                        kierowcy.
                    </p>
                </div>
            </div>

            <div className="grid gap-4 lg:grid-cols-2">
                {posts.map((post) => (
                    <Card key={post.uuid}>
                        <CardContent className="space-y-4 p-4">
                            <div className="flex flex-wrap gap-2">
                                <Badge variant="warning">Alert</Badge>
                                {post.legalImpactLevelLabel && (
                                    <Badge variant="secondary">
                                        {post.legalImpactLevelLabel}
                                    </Badge>
                                )}
                                {post.legalScopeLabel && (
                                    <Badge variant="secondary">
                                        {post.legalScopeLabel}
                                    </Badge>
                                )}
                            </div>

                            <div className="space-y-2">
                                <h3 className="text-lg font-bold text-balance">
                                    {post.legalAlertTitle || post.title}
                                </h3>
                                <p className="text-muted-foreground text-sm leading-6">
                                    {post.legalAlertSummary || post.excerpt}
                                </p>
                            </div>

                            {post.legalAlertExpiresAt && (
                                <div className="text-muted-foreground flex items-center gap-2 text-sm">
                                    <CalendarClock
                                        className="size-4 shrink-0"
                                        aria-hidden="true"
                                    />
                                    <span>
                                        Widoczny do{' '}
                                        {formatDate(post.legalAlertExpiresAt)}
                                    </span>
                                </div>
                            )}

                            <Button asChild size="sm" variant="outline">
                                <Link href={getDriverZonePostDetailsHref(post)}>
                                    Zobacz szczegóły
                                    <ArrowRight
                                        className="size-4 shrink-0"
                                        aria-hidden="true"
                                    />
                                </Link>
                            </Button>
                        </CardContent>
                    </Card>
                ))}
            </div>

            <Button asChild variant="link" className="px-0">
                <Link
                    href={`${driverZoneRoutes.legalUpdates.format()}?alerty=true`}
                >
                    Pokaż wszystkie alerty prawne
                    <ArrowRight
                        className="size-4 shrink-0"
                        aria-hidden="true"
                    />
                </Link>
            </Button>
        </section>
    );
};
