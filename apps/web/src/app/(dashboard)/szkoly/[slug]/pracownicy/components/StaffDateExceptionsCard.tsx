import { CalendarOff } from 'lucide-react';

import { EmptyState } from '@/components/EmptyState';
import { DateTime } from '@/components/time/DateTime';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import { formatIsoDate } from '@/lib/formatters/date';

import type { StaffMemberDetails } from '../lib/schemas';

interface StaffDateExceptionsCardProps {
    dateExceptions: StaffMemberDetails['dateExceptions'];
}

export const StaffDateExceptionsCard = ({
    dateExceptions,
}: StaffDateExceptionsCardProps) => (
    <Card>
        <CardHeader>
            <CardTitle>Wyjątki i urlopy</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
            {dateExceptions.length > 0 ? (
                dateExceptions.map((item) => (
                    <div
                        key={
                            item.uuid ??
                            `${formatIsoDate(item.date)}-${item.from}`
                        }
                        className="border-b pb-2 last:border-0 last:pb-0"
                    >
                        <div className="font-bold">
                            <DateTime date={item.date} />
                        </div>
                        <div className="text-muted-foreground">
                            {item.from}-{item.to} ·{' '}
                            {item.isAvailable ? 'Dostępny' : 'Niedostępny'}
                        </div>
                        {item.note && (
                            <div className="text-muted-foreground mt-1">
                                {item.note}
                            </div>
                        )}
                    </div>
                ))
            ) : (
                <EmptyState
                    icon={CalendarOff}
                    title="Brak wyjątków dostępności"
                    variant="inline"
                />
            )}
        </CardContent>
    </Card>
);
