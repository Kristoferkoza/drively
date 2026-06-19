import { CalendarDays, Clock3 } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import { formatDate } from '@/lib/formatters/date';

import type { PlannedDateExceptionSummary } from './dateExceptionPlanning';

interface PlannedDateExceptionsListProps {
    title: string;
    emptyMessage: string;
    exceptions: PlannedDateExceptionSummary[];
    badgeLabel: string;
}

export const PlannedDateExceptionsList = ({
    title,
    emptyMessage,
    exceptions,
    badgeLabel,
}: PlannedDateExceptionsListProps) => (
    <Card>
        <CardHeader>
            <CardTitle>{title}</CardTitle>
        </CardHeader>
        <CardContent>
            {exceptions.length === 0 ? (
                <div className="text-muted-foreground rounded-xl border border-dashed p-4 text-sm">
                    {emptyMessage}
                </div>
            ) : (
                <div className="grid gap-3 lg:grid-cols-2">
                    {exceptions.map((exception, index) => (
                        <div
                            key={`${exception.date}-${exception.from}-${exception.to}-${index}`}
                            className="space-y-2 rounded-xl border p-4"
                        >
                            <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                                <div className="space-y-1">
                                    <p className="flex items-center gap-2 font-bold">
                                        <CalendarDays
                                            className="size-4 shrink-0"
                                            aria-hidden="true"
                                        />
                                        {formatDate(exception.date, {
                                            long: true,
                                        })}
                                    </p>
                                    <p className="text-muted-foreground flex items-center gap-2 text-sm">
                                        <Clock3
                                            className="size-4 shrink-0"
                                            aria-hidden="true"
                                        />
                                        {exception.from} - {exception.to}
                                    </p>
                                </div>
                                <Badge className="shrink-0">{badgeLabel}</Badge>
                            </div>

                            {exception.note && (
                                <p className="text-muted-foreground text-sm">
                                    {exception.note}
                                </p>
                            )}
                        </div>
                    ))}
                </div>
            )}
        </CardContent>
    </Card>
);
