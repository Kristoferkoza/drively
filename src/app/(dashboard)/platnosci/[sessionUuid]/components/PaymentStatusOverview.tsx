import {
    AlertCircle,
    CheckCircle2,
    Clock3,
    XCircle,
    type LucideIcon,
} from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import {
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';

import { formatDateTime } from '@/lib/formatters/date';
import { formatMoney } from '@/lib/formatters/money';
import {
    paymentCheckoutStatusLabels,
    paymentCheckoutStatusVariants,
    paymentTransactionStatusLabels,
} from '@/lib/payments/labels';
import type { PaymentCheckoutSession } from '@/lib/payments/schemas';

import { PaymentStatusAutoRefresh } from '../PaymentStatusAutoRefresh';
import { PaymentResultInfoItem } from './PaymentResultInfoItem';

type CheckoutStatusContent = {
    title: string;
    description: string;
    icon: LucideIcon;
};

const checkoutStatusContent = {
    PENDING: {
        title: 'Czekamy na potwierdzenie płatności',
        description:
            'Gdy operator potwierdzi płatność, dostęp zostanie odblokowany automatycznie. Ten widok odświeża status bez ręcznego przeładowania.',
        icon: Clock3,
    },
    REQUIRES_ACTION: {
        title: 'Potrzebne jest dodatkowe potwierdzenie',
        description:
            'Operator płatności wymaga jeszcze jednego kroku. Po potwierdzeniu wróć tutaj, żeby sprawdzić aktualny status dostępu.',
        icon: AlertCircle,
    },
    SUCCEEDED: {
        title: 'Płatność zakończona sukcesem',
        description:
            'Dostęp jest aktywny. Możesz przejść do zakupionych materiałów albo wrócić do panelu użytkownika.',
        icon: CheckCircle2,
    },
    FAILED: {
        title: 'Płatność została odrzucona',
        description:
            'Dostęp nie został aktywowany. Wróć do produktu i spróbuj ponownie albo wyślij zgłoszenie, jeśli środki zostały pobrane.',
        icon: XCircle,
    },
    CANCELLED: {
        title: 'Płatność została anulowana',
        description:
            'Nie aktywowaliśmy dostępu do produktu. Możesz wrócić do oferty i rozpocząć płatność ponownie.',
        icon: XCircle,
    },
    EXPIRED: {
        title: 'Link do płatności wygasł',
        description:
            'Ta płatność nie może już aktywować dostępu. Wróć do produktu i rozpocznij nową płatność.',
        icon: XCircle,
    },
} as const satisfies Record<
    PaymentCheckoutSession['status'],
    CheckoutStatusContent
>;

const pendingCheckoutStatuses: PaymentCheckoutSession['status'][] = [
    'PENDING',
    'REQUIRES_ACTION',
];

const getPolicyLabel = (snapshotName: string, fallbackCode: string | null) =>
    snapshotName || fallbackCode || 'Brak';

interface PaymentStatusOverviewProps {
    session: PaymentCheckoutSession;
}

export const PaymentStatusOverview = ({
    session,
}: PaymentStatusOverviewProps) => {
    const statusContent = checkoutStatusContent[session.status];
    const Icon = statusContent.icon;
    const shouldAutoRefresh = pendingCheckoutStatuses.includes(session.status);
    const commissionPolicyLabel = getPolicyLabel(
        session.commissionPolicySnapshot.policyName,
        session.commissionPolicyCode,
    );
    const providerFeePolicyLabel = getPolicyLabel(
        session.providerFeePolicySnapshot.policyName,
        session.providerFeePolicyCode,
    );
    const metricTiles = [
        {
            label: 'Kwota',
            value: formatMoney(session.amount, { currency: session.currency }),
        },
        {
            label: 'Prowizja Drively',
            value: formatMoney(session.platformFeeAmount, {
                currency: session.currency,
            }),
        },
        {
            label: 'Opłata operatora',
            value: formatMoney(session.providerFeeAmount, {
                currency: session.currency,
            }),
        },
        {
            label: 'Dla sprzedawcy',
            value: formatMoney(session.sellerAmount, {
                currency: session.currency,
            }),
        },
        {
            label: 'Zwrócono',
            value: formatMoney(session.refundedAmount, {
                currency: session.currency,
            }),
        },
    ];

    return (
        <>
            <CardHeader className="gap-3">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0 space-y-1">
                        <CardTitle className="flex items-center gap-2">
                            <Icon
                                className="text-primary size-5 shrink-0"
                                aria-hidden="true"
                            />
                            {statusContent.title}
                        </CardTitle>
                        <CardDescription className="wrap-break-word">
                            {session.productName} ·{' '}
                            {session.sourceLabel || session.priceLabel}
                        </CardDescription>
                    </div>

                    <Badge variant={paymentCheckoutStatusVariants[session.status]}>
                        {paymentCheckoutStatusLabels[session.status]}
                    </Badge>
                </div>
            </CardHeader>

            <CardContent className="space-y-5">
                <p className="text-muted-foreground text-sm">
                    {statusContent.description}
                </p>

                <PaymentStatusAutoRefresh enabled={shouldAutoRefresh} />

                <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
                    {metricTiles.map((tile) => (
                        <div key={tile.label} className="rounded-lg border p-4">
                            <p className="text-muted-foreground text-sm">
                                {tile.label}
                            </p>
                            <p className="text-xl font-bold">{tile.value}</p>
                        </div>
                    ))}
                </div>

                <div className="grid gap-4 rounded-lg border p-4 text-sm sm:grid-cols-2 xl:grid-cols-5">
                    <PaymentResultInfoItem
                        label="Status transakcji"
                        value={
                            session.latestTransactionStatus
                                ? paymentTransactionStatusLabels[
                                      session.latestTransactionStatus
                                  ]
                                : 'Nie rozpoczęto'
                        }
                    />
                    <PaymentResultInfoItem
                        label="Ważność płatności"
                        value={
                            session.expiresAt
                                ? formatDateTime(session.expiresAt)
                                : 'Bez terminu'
                        }
                        description={
                            shouldAutoRefresh && session.expiresAt
                                ? 'Po tym terminie rozpocznij nową płatność.'
                                : undefined
                        }
                    />
                    <PaymentResultInfoItem
                        label="Dostęp"
                        value={session.accessGranted ? 'Aktywny' : 'Nieaktywny'}
                    />
                    <PaymentResultInfoItem
                        label="Prowizja Drively"
                        value={commissionPolicyLabel}
                        description={`${session.commissionPolicySnapshot.rate}%`}
                    />
                    <PaymentResultInfoItem
                        label="Opłata operatora"
                        value={providerFeePolicyLabel}
                        description={`${session.providerFeePolicySnapshot.rate}%`}
                    />
                </div>
            </CardContent>
        </>
    );
};
