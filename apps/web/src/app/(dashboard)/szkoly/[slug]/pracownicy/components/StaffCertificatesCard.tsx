import { CalendarClock } from 'lucide-react';

import { DateTime } from '@/components/time/DateTime';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import { formatDaysPl } from '@/utils/pluralizePl';

import type { StaffMemberDetails } from '../lib/schemas';

const EXPIRY_WARNING_DAYS = 30;

type CertificateRow = {
    key: string;
    label: string;
    validUntil: Date | null;
};

const daysUntil = (date: Date) =>
    Math.ceil((date.getTime() - Date.now()) / (1000 * 60 * 60 * 24));

const statusFor = (validUntil: Date | null) => {
    if (!validUntil) {
        return { label: 'Nieprowadzone', variant: 'secondary' as const };
    }
    const days = daysUntil(validUntil);
    if (days < 0)
        return { label: 'Po terminie', variant: 'destructive' as const };
    if (days === 0) return { label: 'Dziś', variant: 'warning' as const };
    if (days <= EXPIRY_WARNING_DAYS) {
        return {
            label: `Za ${formatDaysPl(days)}`,
            variant: 'warning' as const,
        };
    }
    return { label: 'Ważne', variant: 'success' as const };
};

/**
 * Instructor certificate expiry dates (L26-KAD-01).
 *
 * An instructor stops being allowed to teach the day one of these lapses, so
 * the card states the deadline and how close it is. A school that does not
 * track a date sees "not tracked" rather than a false alarm.
 */
export const StaffCertificatesCard = ({
    staff,
}: {
    staff: StaffMemberDetails;
}) => {
    const rows: CertificateRow[] = [
        {
            key: 'medical',
            label: 'Badania lekarskie',
            validUntil: staff.medicalExamValidUntil,
        },
        {
            key: 'psychological',
            label: 'Badania psychologiczne',
            validUntil: staff.psychologicalExamValidUntil,
        },
        {
            key: 'licence',
            label: 'Legitymacja instruktora',
            validUntil: staff.instructorLicenceValidUntil,
        },
    ];

    return (
        <Card>
            <CardHeader>
                <CardTitle>Uprawnienia i ważności</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
                {rows.map((row) => {
                    const status = statusFor(row.validUntil);
                    return (
                        <div
                            key={row.key}
                            className="flex flex-wrap items-center justify-between gap-2"
                        >
                            <div className="min-w-0">
                                <p className="truncate text-sm">{row.label}</p>
                                <p className="text-muted-foreground text-xs">
                                    {row.validUntil ? (
                                        <>
                                            ważne do{' '}
                                            <DateTime
                                                date={row.validUntil}
                                                format="date"
                                            />
                                        </>
                                    ) : (
                                        'termin nieodnotowany'
                                    )}
                                </p>
                            </div>
                            <Badge variant={status.variant}>
                                {status.label}
                            </Badge>
                        </div>
                    );
                })}
                <p className="text-muted-foreground flex items-start gap-2 text-xs">
                    <CalendarClock
                        className="mt-0.5 size-3 shrink-0"
                        aria-hidden="true"
                    />
                    Kończące się terminy trafiają do skrzynki spraw
                    operacyjnych.
                </p>
            </CardContent>
        </Card>
    );
};
