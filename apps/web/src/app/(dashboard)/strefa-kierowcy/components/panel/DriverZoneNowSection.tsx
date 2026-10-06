import Link from 'next/link';

import { ArrowRight } from 'lucide-react';

import { DateTime } from '@/components/time/DateTime';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import { cn } from '@/lib/cn';

import type { DriverZoneMove } from '../../lib/panel/next-moves';

interface DriverZoneNowSectionProps {
    moves: DriverZoneMove[];
}

/** Colour only for time, and only here: urgency a move does not have would be decoration. */
const getDeadlineClassName = (urgency: DriverZoneMove['urgency']): string => {
    if (urgency === 'expiring' || urgency === 'overdue') {
        return 'text-danger-text font-bold';
    }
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
                {moves.map((move, index) => (
                    <div
                        key={move.key}
                        className="flex flex-col gap-3 px-6 py-4 sm:flex-row sm:items-center sm:justify-between"
                    >
                        <div className="min-w-0 space-y-1">
                            <p className="font-bold">{move.title}</p>
                            <p className="text-muted-foreground text-sm">
                                {move.reason}
                            </p>
                            {move.officialLink && (
                                <a
                                    href={move.officialLink.href}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="focus-visible:focus-ring text-primary-text inline-block rounded-md text-sm font-bold underline"
                                >
                                    {move.officialLink.label}
                                </a>
                            )}
                            {move.dueAt && (
                                <p
                                    className={cn(
                                        'text-xs tabular-nums',
                                        getDeadlineClassName(move.urgency),
                                    )}
                                >
                                    {move.urgency === 'overdue'
                                        ? 'Termin minął: '
                                        : move.urgency === 'expiring'
                                          ? 'Wygasa: '
                                          : `${move.dueLabel ?? 'Termin'}: `}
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
                            // The moves are sorted by urgency, so the first is the one to do now.
                            variant={index === 0 ? 'default' : 'outline'}
                            icon={ArrowRight}
                            iconPosition="end"
                            className="w-full shrink-0 sm:w-auto"
                        >
                            <Link href={move.href}>{move.actionLabel}</Link>
                        </Button>
                    </div>
                ))}
            </CardContent>
        </Card>
    );
};
