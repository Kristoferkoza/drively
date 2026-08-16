import Link from 'next/link';

import { ArrowRight } from 'lucide-react';

import { DateTime } from '@/components/time/DateTime';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';

import { driverZoneRoutes } from '@/lib/routes';
import { formatDaysPl } from '@/utils/pluralizePl';

import type { TemporaryLicenceWindow } from '../../lib/panel/deadlines';

interface DriverZoneAfterPassingSectionProps {
    window: TemporaryLicenceWindow | null;
}

export const DriverZoneAfterPassingSection = ({
    window: temporaryLicence,
}: DriverZoneAfterPassingSectionProps) => {
    if (!temporaryLicence) return null;

    const isExpired = temporaryLicence.daysLeft === 0;
    const expiryDate = (
        <DateTime date={temporaryLicence.expiresAt} format="date" />
    );

    return (
        <Card>
            <CardHeader>
                <CardTitle>Po zdaniu</CardTitle>
                <CardDescription>
                    Egzamin praktyczny zdany{' '}
                    <DateTime date={temporaryLicence.passedAt} format="date" />.
                </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                <div className="rounded-md border p-4">
                    <p className="font-heading text-label text-muted-foreground uppercase">
                        Tymczasowe prawo jazdy w mObywatel
                    </p>
                    <p className="text-2xl font-bold tabular-nums">
                        {isExpired
                            ? 'Okres minął'
                            : formatDaysPl(temporaryLicence.daysLeft)}
                    </p>
                    {/* The date belongs to the temporary licence. Kept after it
                        expired, it read as the expiry of the document from the
                        office: the one thing a fresh driver must not misread. */}
                    <p className="text-muted-foreground text-sm">
                        {isExpired ? (
                            <>
                                Tymczasowe uprawnienie wygasło {expiryDate}.
                                Jeździsz na dokumencie odebranym w urzędzie.
                            </>
                        ) : (
                            <>
                                Do tego czasu jeździsz w kraju bez plastikowego
                                dokumentu. Ważne do {expiryDate}.
                            </>
                        )}
                    </p>
                </div>

                <div className="flex flex-wrap gap-2">
                    <Button
                        asChild
                        size="sm"
                        variant="outline"
                        icon={ArrowRight}
                        iconPosition="end"
                        className="max-sm:min-h-11"
                    >
                        <Link href={driverZoneRoutes.probationPeriod.format()}>
                            Policz okres próbny
                        </Link>
                    </Button>
                    <Button
                        asChild
                        size="sm"
                        variant="outline"
                        icon={ArrowRight}
                        iconPosition="end"
                        className="max-sm:min-h-11"
                    >
                        <Link href={driverZoneRoutes.driverReminders.format()}>
                            Ustaw przypomnienia
                        </Link>
                    </Button>
                </div>
            </CardContent>
        </Card>
    );
};
