import Link from 'next/link';

import { Building2, CalendarClock, Car, Clock3 } from 'lucide-react';

import { IconText } from '@/components/IconText';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';

import { formatDateTime } from '@/lib/formatters/date';
import { calculatePercent, formatNumber } from '@/lib/formatters/number';
import { searchRoutes } from '@/lib/routes';
import type { DrivingHourBalance } from '@/lib/school-services';

const getBalanceStatusLabel = (balance: DrivingHourBalance): string => {
    if (balance.status === 'used_up') return 'Wykorzystane';
    if (balance.status === 'cancelled') return 'Anulowane';
    if (balance.availableUnits <= 0) return 'Brak dostępnych godzin';
    return 'Aktywne';
};

const getBalanceStatusVariant = (balance: DrivingHourBalance) => {
    if (balance.status === 'used_up') return 'default' as const;
    if (balance.status === 'cancelled') return 'destructive' as const;
    if (balance.availableUnits <= 0) return 'warning' as const;
    return 'success' as const;
};

interface DrivingHourBalanceCardProps {
    balance: DrivingHourBalance;
}

export const DrivingHourBalanceCard = ({
    balance,
}: DrivingHourBalanceCardProps) => {
    const reservedOrUsedUnits = balance.usedUnits + balance.scheduledUnits;
    const progress = calculatePercent(
        reservedOrUsedUnits,
        balance.purchasedUnits,
    );

    return (
        <Card className="border-border shadow-sm">
            <CardContent className="space-y-4 p-4">
                <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                    <div className="flex min-w-0 items-start gap-3">
                        <div
                            className="bg-primary text-primary-foreground flex size-11 shrink-0 items-center justify-center rounded-full font-bold"
                            aria-hidden="true"
                        >
                            {balance.category ?? '-'}
                        </div>

                        <div className="min-w-0 space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                                <h2 className="text-foreground text-base font-bold">
                                    {balance.serviceName}
                                </h2>
                                <Badge
                                    variant={getBalanceStatusVariant(balance)}
                                >
                                    {getBalanceStatusLabel(balance)}
                                </Badge>
                            </div>

                            <IconText
                                icon={Building2}
                                className="text-muted-foreground gap-1 text-xs"
                                iconClassName="size-3"
                            >
                                {balance.schoolName}
                            </IconText>
                        </div>
                    </div>

                    <Button size="xs" variant="outline" asChild>
                        <Link
                            href={searchRoutes.school.format({
                                schoolUuid: balance.schoolUuid,
                            })}
                        >
                            Dokup godziny
                        </Link>
                    </Button>
                </div>

                <div className="grid gap-3 text-sm md:grid-cols-3">
                    <div className="bg-muted/50 rounded-md px-3 py-2">
                        <p className="text-muted-foreground text-xs">
                            Dostępne do zaplanowania
                        </p>
                        <p className="text-foreground font-bold">
                            {formatNumber(balance.availableUnits)}{' '}
                            {balance.unitLabel}
                        </p>
                    </div>
                    <div className="bg-muted/50 rounded-md px-3 py-2">
                        <p className="text-muted-foreground text-xs">
                            Już zaplanowane
                        </p>
                        <p className="text-foreground font-bold">
                            {formatNumber(balance.scheduledUnits)}{' '}
                            {balance.unitLabel}
                        </p>
                    </div>
                    <div className="bg-muted/50 rounded-md px-3 py-2">
                        <p className="text-muted-foreground text-xs">
                            Wykorzystane
                        </p>
                        <p className="text-foreground font-bold">
                            {formatNumber(balance.usedUnits)}{' '}
                            {balance.unitLabel}
                        </p>
                    </div>
                </div>

                <div className="space-y-2 border-t pt-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                        <IconText icon={Car} className="gap-1">
                            Kupione: {formatNumber(balance.purchasedUnits)}{' '}
                            {balance.unitLabel}
                        </IconText>
                        <span className="text-muted-foreground">
                            {formatNumber(progress)}% salda zajęte
                        </span>
                    </div>
                    <Progress
                        value={progress}
                        aria-label={`${formatNumber(progress)}% salda zajęte`}
                    />
                </div>

                <div className="text-muted-foreground flex flex-wrap gap-x-4 gap-y-2 text-xs">
                    <IconText icon={Clock3} className="gap-1">
                        Zakup: {formatDateTime(balance.createdAt)}
                    </IconText>
                    {balance.expiresAt && (
                        <IconText icon={CalendarClock} className="gap-1">
                            Ważne do: {formatDateTime(balance.expiresAt)}
                        </IconText>
                    )}
                </div>
            </CardContent>
        </Card>
    );
};
