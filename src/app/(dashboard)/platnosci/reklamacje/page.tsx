import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';

import { LifeBuoy, RotateCcw } from 'lucide-react';

import { DashboardHeader } from '@/components/DashboardHeader';
import { Badge, type BadgeVariant } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';

import { formatDateTime } from '@/lib/formatters/date';
import { formatMoney } from '@/lib/formatters/money';
import { getPaymentAdminComplaints } from '@/lib/payments/api';
import type { PaymentComplaint } from '@/lib/payments/schemas';
import { paymentRoutes } from '@/lib/routes';

import { PaymentComplaintAdminActions } from './components/PaymentComplaintAdminActions';

export const metadata: Metadata = {
    title: 'Reklamacje płatności',
    description: 'Kolejka obsługi reklamacji i zgłoszeń płatniczych w Drively',
};

interface PaymentComplaintAdminPageProps {
    searchParams: Promise<Record<string, string | string[] | undefined>>;
}

const complaintTypeLabels: Record<PaymentComplaint['complaintType'], string> = {
    REFUND_REQUEST: 'Prośba o zwrot',
    ACCESS_PROBLEM: 'Problem z dostępem',
    INVOICE_REQUEST: 'Dokument sprzedaży',
    OTHER: 'Inna sprawa',
};

const complaintStatusLabels: Record<PaymentComplaint['status'], string> = {
    NEW: 'Nowa',
    IN_REVIEW: 'W weryfikacji',
    RESOLVED: 'Rozwiązana',
    REJECTED: 'Odrzucona',
    CANCELLED: 'Anulowana',
};

const complaintStatusVariants: Record<
    PaymentComplaint['status'],
    BadgeVariant
> = {
    NEW: 'pending',
    IN_REVIEW: 'pending',
    RESOLVED: 'success',
    REJECTED: 'destructive',
    CANCELLED: 'secondary',
};

const statusFilters = [
    { label: 'Wszystkie', value: '' },
    { label: 'Nowe', value: 'NEW' },
    { label: 'W weryfikacji', value: 'IN_REVIEW' },
    { label: 'Rozwiązane', value: 'RESOLVED' },
    { label: 'Odrzucone', value: 'REJECTED' },
    { label: 'Anulowane', value: 'CANCELLED' },
] as const;

const resolveStatusFilter = (
    value: string | string[] | undefined,
): PaymentComplaint['status'] | undefined => {
    const rawValue = Array.isArray(value) ? value[0] : value;
    if (
        rawValue === 'NEW' ||
        rawValue === 'IN_REVIEW' ||
        rawValue === 'RESOLVED' ||
        rawValue === 'REJECTED' ||
        rawValue === 'CANCELLED'
    ) {
        return rawValue;
    }
    return undefined;
};

const buildFilterHref = (status: string) => {
    if (!status) return paymentRoutes.complaintAdmin.format();
    return `${paymentRoutes.complaintAdmin.format()}?status=${status}`;
};

const PaymentComplaintAdminPage = async ({
    searchParams,
}: PaymentComplaintAdminPageProps) => {
    const params = await searchParams;
    const status = resolveStatusFilter(params.status);
    const complaints = await getPaymentAdminComplaints({ status });
    if (complaints === null) {
        redirect(paymentRoutes.account.format());
    }

    const openComplaints = complaints.filter(
        (complaint) =>
            complaint.status === 'NEW' || complaint.status === 'IN_REVIEW',
    ).length;
    const refundComplaints = complaints.filter(
        (complaint) => complaint.complaintType === 'REFUND_REQUEST',
    ).length;

    return (
        <div className="space-y-6">
            <DashboardHeader
                icon={LifeBuoy}
                title="Reklamacje płatności"
                description="Kolejka zgłoszeń płatniczych dla supportu. Decyzja może od razu utworzyć demo-zwrot i powiązać go ze zgłoszeniem."
                backLinkHref={paymentRoutes.account.format()}
                backLinkText="Wróć do płatności profilu"
            >
                <Button asChild variant="outline">
                    <Link href={paymentRoutes.operationsAdmin.format()}>
                        Monitoring płatności
                    </Link>
                </Button>
            </DashboardHeader>

            <div className="grid gap-3 md:grid-cols-3">
                <Card>
                    <CardContent className="p-4">
                        <p className="text-muted-foreground text-sm">
                            Zgłoszenia w widoku
                        </p>
                        <p className="text-2xl font-bold">
                            {complaints.length}
                        </p>
                    </CardContent>
                </Card>
                <Card>
                    <CardContent className="p-4">
                        <p className="text-muted-foreground text-sm">
                            Otwarte sprawy
                        </p>
                        <p className="text-2xl font-bold">{openComplaints}</p>
                    </CardContent>
                </Card>
                <Card>
                    <CardContent className="p-4">
                        <p className="text-muted-foreground text-sm">
                            Prośby o zwrot
                        </p>
                        <p className="text-2xl font-bold">{refundComplaints}</p>
                    </CardContent>
                </Card>
            </div>

            <div className="flex flex-wrap gap-2">
                {statusFilters.map((filter) => (
                    <Button
                        key={filter.value || 'all'}
                        asChild
                        size="sm"
                        variant={
                            filter.value === (status ?? '')
                                ? 'default'
                                : 'outline'
                        }
                    >
                        <Link href={buildFilterHref(filter.value)}>
                            {filter.label}
                        </Link>
                    </Button>
                ))}
            </div>

            <div className="space-y-4">
                {complaints.length === 0 ? (
                    <Card>
                        <CardContent className="text-muted-foreground p-6 text-sm">
                            Brak zgłoszeń płatniczych dla wybranego filtra.
                        </CardContent>
                    </Card>
                ) : (
                    complaints.map((complaint) => (
                        <Card key={complaint.uuid}>
                            <CardHeader className="gap-3">
                                <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                                    <div className="space-y-1">
                                        <CardTitle>
                                            {complaint.subject}
                                        </CardTitle>
                                        <CardDescription>
                                            {
                                                complaintTypeLabels[
                                                    complaint.complaintType
                                                ]
                                            }{' '}
                                            ·{' '}
                                            {formatDateTime(
                                                complaint.createdAt,
                                            )}
                                        </CardDescription>
                                    </div>
                                    <Badge
                                        variant={
                                            complaintStatusVariants[
                                                complaint.status
                                            ]
                                        }
                                    >
                                        {
                                            complaintStatusLabels[
                                                complaint.status
                                            ]
                                        }
                                    </Badge>
                                </div>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="grid gap-3 text-sm md:grid-cols-4">
                                    <div className="rounded-lg border p-3">
                                        <p className="text-muted-foreground">
                                            Checkout
                                        </p>
                                        <Button
                                            asChild
                                            variant="link"
                                            className="h-auto p-0"
                                        >
                                            <Link
                                                href={paymentRoutes.checkoutResult.format(
                                                    {
                                                        sessionUuid:
                                                            complaint.checkoutSessionUuid,
                                                    },
                                                )}
                                            >
                                                Otwórz płatność
                                            </Link>
                                        </Button>
                                    </div>
                                    <div className="rounded-lg border p-3">
                                        <p className="text-muted-foreground">
                                            Kwota zgłoszenia
                                        </p>
                                        <p className="font-bold">
                                            {complaint.requestedAmount == null
                                                ? 'Nie podano'
                                                : formatMoney(
                                                      complaint.requestedAmount,
                                                      {
                                                          currency:
                                                              complaint.currency,
                                                      },
                                                  )}
                                        </p>
                                    </div>
                                    <div className="rounded-lg border p-3">
                                        <p className="text-muted-foreground">
                                            Dostępne do zwrotu
                                        </p>
                                        <p className="font-bold">
                                            {formatMoney(
                                                complaint.refundableAmount,
                                                {
                                                    currency:
                                                        complaint.currency,
                                                },
                                            )}
                                        </p>
                                    </div>
                                    <div className="rounded-lg border p-3">
                                        <p className="text-muted-foreground">
                                            Kontakt
                                        </p>
                                        <p className="font-bold">
                                            {complaint.contactEmail ||
                                                'konto użytkownika'}
                                        </p>
                                    </div>
                                </div>

                                <p className="text-muted-foreground text-sm">
                                    {complaint.message}
                                </p>

                                {complaint.refund && (
                                    <div className="flex items-start gap-3 rounded-lg border p-3 text-sm">
                                        <RotateCcw
                                            className="text-primary mt-0.5 size-4"
                                            aria-hidden="true"
                                        />
                                        <div>
                                            <p className="font-bold">
                                                Powiązany zwrot:{' '}
                                                {formatMoney(
                                                    complaint.refund.amount,
                                                    {
                                                        currency:
                                                            complaint.refund
                                                                .currency,
                                                    },
                                                )}
                                            </p>
                                            <p className="text-muted-foreground">
                                                Status {complaint.refund.status}{' '}
                                                ·{' '}
                                                {complaint.refund.processedAt
                                                    ? formatDateTime(
                                                          complaint.refund
                                                              .processedAt,
                                                      )
                                                    : 'oczekuje'}
                                            </p>
                                        </div>
                                    </div>
                                )}

                                {(complaint.handledAt ||
                                    complaint.resolutionNote) && (
                                    <div className="rounded-lg border p-3 text-sm">
                                        <p className="font-bold">
                                            Ostatnia decyzja supportu
                                        </p>
                                        {complaint.handledAt && (
                                            <p className="text-muted-foreground">
                                                {formatDateTime(
                                                    complaint.handledAt,
                                                )}
                                                {complaint.handledByEmail
                                                    ? ` · ${complaint.handledByEmail}`
                                                    : ''}
                                            </p>
                                        )}
                                        {complaint.resolutionNote && (
                                            <p className="text-muted-foreground mt-1">
                                                {complaint.resolutionNote}
                                            </p>
                                        )}
                                    </div>
                                )}

                                <PaymentComplaintAdminActions
                                    complaint={complaint}
                                />
                            </CardContent>
                        </Card>
                    ))
                )}
            </div>
        </div>
    );
};

export default PaymentComplaintAdminPage;
