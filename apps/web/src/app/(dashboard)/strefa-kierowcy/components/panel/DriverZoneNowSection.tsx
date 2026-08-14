import Link from 'next/link';

import { ArrowRight } from 'lucide-react';

import { DateTime } from '@/components/time/DateTime';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import { cn } from '@/lib/cn';

import type { DriverZoneMove } from '../../lib/panel/nextMoves';

interface DriverZoneNowSectionProps {
    moves: DriverZoneMove[];
}

/**
 * Colour appears here and nowhere else on the screen, and only for time:
 * a deadline already missed, or one inside a week. A move without a deadline
 * stays neutral, because urgency it does not have would be decoration.
 */
const getDeadlineClassName = (urgency: DriverZoneMove['urgency']): string => {
    if (urgency === 'overdue') return 'text-danger-text font-bold';
    if (urgency === 'soon') return 'text-warning-text font-bold';

    return 'text-muted-foreground';
};

export const DriverZoneNowSection = ({ moves }: DriverZoneNowSectionProps) => {
    if (moves.length === 0) return null;

    return (
        <Card>
            <CardHeader>
                <CardTitle>Teraz</CardTitle>
            </CardHeader>
            <CardContent className="divide-border divide-y p-0">
                {moves.map((move) => (
                    <div
                        key={move.key}
                        className="flex flex-col gap-3 px-6 py-4 sm:flex-row sm:items-center sm:justify-between"
                    >
                        <div className="min-w-0 space-y-1">
                            <p className="font-bold">{move.title}</p>
                            <p className="text-muted-foreground text-sm">
                                {move.reason}
                            </p>
                            {move.dueAt && (
                                <p
                                    className={cn(
                                        'text-xs tabular-nums',
                                        getDeadlineClassName(move.urgency),
                                    )}
                                >
                                    {move.urgency === 'overdue'
                                        ? 'Termin minął: '
                                        : 'Termin: '}
                                    <DateTime
                                        date={move.dueAt}
                                        format="datetime"
                                    />
                                </p>
                            )}
                        </div>

                        <Button
                            asChild
                            size="sm"
                            variant="outline"
                            icon={ArrowRight}
                            iconPosition="end"
                            // The touch target stays 44px on a phone; the small size is for pointers.
                            className="w-full shrink-0 max-sm:min-h-11 sm:w-auto"
                        >
                            <Link href={move.href}>{move.actionLabel}</Link>
                        </Button>
                    </div>
                ))}
            </CardContent>
        </Card>
    );
};
