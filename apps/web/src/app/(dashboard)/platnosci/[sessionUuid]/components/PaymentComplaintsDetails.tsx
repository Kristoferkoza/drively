import { MessageSquare } from 'lucide-react';

import { formatDateTime } from '@/lib/formatters/date';
import { formatMoney } from '@/lib/formatters/money';
import {
    getPaymentComplaintStatusLabel,
    paymentComplaintTypeLabels,
    paymentRefundStatusLabels,
} from '@/lib/payments/labels';
import type { PaymentCheckoutSession } from '@/lib/payments/schemas';

import { PaymentComplaintCancelButton } from '../PaymentComplaintCancelButton';
import { PaymentComplaintForm } from '../PaymentComplaintForm';
import { PaymentSectionCard } from './PaymentSectionCard';

interface PaymentComplaintsDetailsProps {
    session: PaymentCheckoutSession;
}

export const PaymentComplaintsDetails = ({
    session,
}: PaymentComplaintsDetailsProps) => (
    <PaymentSectionCard
        icon={MessageSquare}
        title="Reklamacje i zgłoszenia"
        description="Wyślij zgłoszenie, gdy płatność, dostęp albo dokument sprzedaży wymagają wyjaśnienia."
        contentClassName="space-y-4"
    >
        {session.complaints.length > 0 && (
            <div className="space-y-3">
                {session.complaints.map((complaint) => (
                    <div
                        key={complaint.uuid}
                        className="bg-background rounded-none border p-3 text-sm"
                    >
                        <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                            <div className="min-w-0 space-y-1">
                                <p className="font-bold wrap-break-word">
                                    {complaint.subject}
                                </p>
                                <p className="text-muted-foreground">
                                    {
                                        paymentComplaintTypeLabels[
                                            complaint.complaintType
                                        ]
                                    }{' '}
                                    ·{' '}
                                    {getPaymentComplaintStatusLabel(
                                        complaint.status,
                                    )}
                                </p>
                            </div>
                            <p className="text-muted-foreground shrink-0 text-xs">
                                {formatDateTime(complaint.createdAt)}
                            </p>
                        </div>

                        <p className="text-muted-foreground mt-2 wrap-break-word">
                            {complaint.message}
                        </p>

                        {complaint.requestedAmount != null && (
                            <p className="text-muted-foreground mt-2 text-xs">
                                Kwota w zgłoszeniu:{' '}
                                <span className="text-foreground font-bold">
                                    {formatMoney(complaint.requestedAmount, {
                                        currency: complaint.currency,
                                    })}
                                </span>
                            </p>
                        )}

                        {complaint.refund && (
                            <p className="text-muted-foreground mt-2 text-xs">
                                Powiązany zwrot:{' '}
                                <span className="text-foreground font-bold">
                                    {formatMoney(complaint.refund.amount, {
                                        currency: complaint.refund.currency,
                                    })}
                                </span>
                                {' · '}
                                {
                                    paymentRefundStatusLabels[
                                        complaint.refund.status
                                    ]
                                }
                            </p>
                        )}

                        {complaint.handledAt && (
                            <p className="text-muted-foreground mt-2 text-xs">
                                Ostatnia aktualizacja:{' '}
                                {formatDateTime(complaint.handledAt)}
                            </p>
                        )}

                        {complaint.resolutionNote && (
                            <p className="text-muted-foreground mt-2 text-xs">
                                Odpowiedź obsługi: {complaint.resolutionNote}
                            </p>
                        )}

                        {complaint.canBeCancelledByUser && (
                            <PaymentComplaintCancelButton
                                sessionUuid={session.uuid}
                                complaintUuid={complaint.uuid}
                            />
                        )}
                    </div>
                ))}
            </div>
        )}

        {session.canComplain ? (
            <PaymentComplaintForm
                sessionUuid={session.uuid}
                currency={session.currency}
                maxRequestedAmount={session.originalAmount}
            />
        ) : (
            <p className="text-muted-foreground text-sm">
                Nowe zgłoszenie wyślesz, gdy obsługa rozpatrzy obecne albo gdy
                je anulujesz.
            </p>
        )}
    </PaymentSectionCard>
);
