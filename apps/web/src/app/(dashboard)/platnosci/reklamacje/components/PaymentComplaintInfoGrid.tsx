import Link from 'next/link';

import { Button } from '@/components/ui/button';

import { isRouteDisabled } from '@/lib/feature-flags';
import { formatMoney } from '@/lib/formatters/money';
import type { PaymentComplaint } from '@/lib/payments/schemas';
import { paymentRoutes } from '@/lib/routes';

interface PaymentComplaintInfoGridProps {
    complaint: PaymentComplaint;
}

export const PaymentComplaintInfoGrid = ({
    complaint,
}: PaymentComplaintInfoGridProps) => {
    // The checkout result page is behind the marketplace flag while this screen settles money
    // already taken, so without the page the identifier is what the operator works with.
    const checkoutHref = paymentRoutes.checkoutResult.format({
        sessionUuid: complaint.checkoutSessionUuid,
    });

    return (
        <div className="grid gap-3 text-sm md:grid-cols-4">
            <div className="rounded-none border p-3">
                <p className="text-muted-foreground">Płatność</p>
                {isRouteDisabled(checkoutHref) ? (
                    <p className="font-mono text-xs break-all">
                        {complaint.checkoutSessionUuid}
                    </p>
                ) : (
                    <Button asChild variant="link" className="h-auto p-0">
                        <Link href={checkoutHref}>Otwórz płatność</Link>
                    </Button>
                )}
            </div>
            <div className="rounded-none border p-3">
                <p className="text-muted-foreground">Kwota zgłoszenia</p>
                <p className="font-bold">
                    {complaint.requestedAmount == null
                        ? 'Nie podano'
                        : formatMoney(complaint.requestedAmount, {
                              currency: complaint.currency,
                          })}
                </p>
            </div>
            <div className="rounded-none border p-3">
                <p className="text-muted-foreground">Dostępne do zwrotu</p>
                <p className="font-bold">
                    {formatMoney(complaint.refundableAmount, {
                        currency: complaint.currency,
                    })}
                </p>
            </div>
            <div className="rounded-none border p-3">
                <p className="text-muted-foreground">Kontakt</p>
                <p className="font-bold">
                    {complaint.contactEmail || 'adres z konta użytkownika'}
                </p>
            </div>
        </div>
    );
};
