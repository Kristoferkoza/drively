import Link from 'next/link';

import {
    Banknote,
    Building2,
    CalendarCheck2,
    CalendarClock,
    Car,
    ClipboardList,
    PackageCheck,
} from 'lucide-react';

import { IconText } from '@/components/IconText';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

import { formatDateTime } from '@/lib/formatters/date';
import { formatMoney } from '@/lib/formatters/money';
import { formatNumber } from '@/lib/formatters/number';
import { myCourseRoutes, searchRoutes } from '@/lib/routes';

import {
    getMyServiceOrderFulfillmentTypeLabel,
    getMyServiceOrderServiceTypeLabel,
    type MyServiceOrder,
} from '../../lib/service-orders';
import {
    MyServiceOrderFulfillmentStatusBadge,
    MyServiceOrderPaymentStatusBadge,
} from './MyServiceOrderStatusBadge';

interface MyServiceOrderCardProps {
    order: MyServiceOrder;
}

export const MyServiceOrderCard = ({ order }: MyServiceOrderCardProps) => (
    <Card className="border-border shadow-sm">
        <CardContent className="space-y-4 p-4">
            <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                <div className="flex min-w-0 items-start gap-3">
                    <div
                        className="bg-primary text-primary-foreground flex size-11 shrink-0 items-center justify-center rounded-full"
                        aria-hidden="true"
                    >
                        <PackageCheck className="size-5" />
                    </div>

                    <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                            <h2 className="text-foreground text-base font-bold">
                                {order.serviceName}
                            </h2>
                            <MyServiceOrderPaymentStatusBadge
                                status={order.status}
                            />
                            <MyServiceOrderFulfillmentStatusBadge
                                status={order.fulfillmentStatus}
                            />
                            {order.drivingHourBalanceUuid && (
                                <Badge variant="secondary">Saldo godzin</Badge>
                            )}
                        </div>

                        <IconText
                            icon={Building2}
                            className="text-muted-foreground gap-1 text-xs"
                            iconClassName="size-3"
                        >
                            {order.schoolName}
                        </IconText>
                    </div>
                </div>

                <div className="flex flex-wrap gap-2 md:justify-end">
                    {order.drivingHourBalanceUuid && (
                        <Button size="xs" variant="outline" asChild>
                            <Link
                                href={myCourseRoutes.drivingHourBalances.format()}
                            >
                                Zobacz saldo
                            </Link>
                        </Button>
                    )}
                    <Button size="xs" variant="outline" asChild>
                        <Link
                            href={searchRoutes.school.format({
                                schoolUuid: order.schoolUuid,
                            })}
                        >
                            Strona szkoły
                        </Link>
                    </Button>
                </div>
            </div>

            <div className="grid gap-3 text-sm md:grid-cols-3">
                <div className="bg-muted/50 rounded-md px-3 py-2">
                    <p className="text-muted-foreground text-xs">Typ usługi</p>
                    <p className="text-foreground font-bold">
                        {getMyServiceOrderServiceTypeLabel(order.serviceType)}
                    </p>
                </div>
                <div className="bg-muted/50 rounded-md px-3 py-2">
                    <p className="text-muted-foreground text-xs">
                        Sposób realizacji
                    </p>
                    <p className="text-foreground font-bold">
                        {getMyServiceOrderFulfillmentTypeLabel(
                            order.fulfillmentType,
                        )}
                    </p>
                </div>
                <div className="bg-muted/50 rounded-md px-3 py-2">
                    <p className="text-muted-foreground text-xs">
                        Ilość i cena
                    </p>
                    <p className="text-foreground font-bold">
                        {formatNumber(order.quantity)} {order.unitLabel} ×{' '}
                        {formatMoney(order.unitPrice)}
                    </p>
                </div>
            </div>

            <div className="grid gap-3 border-t pt-4 text-sm md:grid-cols-2">
                <IconText icon={Banknote} className="gap-2">
                    Kwota:{' '}
                    <span className="font-bold">
                        {formatMoney(order.totalAmount)}
                    </span>
                </IconText>
                <IconText icon={CalendarClock} className="gap-2">
                    Zakup: {formatDateTime(order.paidAt ?? order.createdAt)}
                </IconText>
                <IconText icon={CalendarCheck2} className="gap-2">
                    Realizacja: {formatDateTime(order.fulfilledAt)}
                </IconText>
                <IconText icon={Car} className="gap-2">
                    Źródło: {order.sourceLabel || 'Usługa szkoły'}
                </IconText>
            </div>

            {order.fulfillmentNote ? (
                <div className="bg-muted/40 rounded-md p-3 text-sm">
                    <IconText
                        icon={ClipboardList}
                        className="mb-1 gap-2 font-bold"
                    >
                        Notatka realizacji
                    </IconText>
                    <p className="text-muted-foreground">
                        {order.fulfillmentNote}
                    </p>
                </div>
            ) : null}
        </CardContent>
    </Card>
);
