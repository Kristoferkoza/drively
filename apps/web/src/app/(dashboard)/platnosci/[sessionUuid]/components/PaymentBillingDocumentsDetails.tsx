import { ReceiptText } from 'lucide-react';

import { BRAND_NAME } from '@/lib/brand';
import { formatDate } from '@/lib/formatters/date';
import { formatMoney } from '@/lib/formatters/money';
import {
    paymentBillingDocumentStatusLabels,
    paymentBillingDocumentTypeLabels,
} from '@/lib/payments/labels';
import type { PaymentCheckoutSession } from '@/lib/payments/schemas';

import { PaymentResultInfoItem } from './PaymentResultInfoItem';
import { PaymentSectionCard } from './PaymentSectionCard';

interface PaymentBillingDocumentsDetailsProps {
    session: PaymentCheckoutSession;
}

export const PaymentBillingDocumentsDetails = ({
    session,
}: PaymentBillingDocumentsDetailsProps) => {
    if (session.billingDocuments.length === 0) return null;

    return (
        <PaymentSectionCard
            icon={ReceiptText}
            title="Dokumenty sprzedaży"
            description="Potwierdzenia wpłaty i faktury powiązane z tą płatnością."
        >
            {session.billingDocuments.map((document) => (
                <div
                    key={document.uuid}
                    className="bg-background grid gap-3 rounded-none border p-3 text-sm sm:grid-cols-2 lg:grid-cols-4"
                >
                    <PaymentResultInfoItem
                        label="Typ"
                        value={
                            paymentBillingDocumentTypeLabels[
                                document.documentType
                            ]
                        }
                    />
                    <PaymentResultInfoItem
                        label="Numer"
                        value={document.number}
                    />
                    <PaymentResultInfoItem
                        label="Data wystawienia"
                        value={formatDate(document.issueDate)}
                    />
                    <PaymentResultInfoItem
                        label="Kwota"
                        value={formatMoney(document.amount, {
                            currency: document.currency,
                        })}
                    />
                    <p className="text-muted-foreground sm:col-span-2 lg:col-span-4">
                        Status:{' '}
                        {paymentBillingDocumentStatusLabels[document.status]}
                        {' · '}Nabywca: {document.buyerName}
                        {document.buyerTaxId
                            ? ` · NIP: ${document.buyerTaxId}`
                            : ''}
                        {document.sellerName
                            ? ` · Sprzedawca: ${document.sellerName}`
                            : ''}
                    </p>
                    {document.demoDocument && (
                        <p className="text-muted-foreground sm:col-span-2 lg:col-span-4">
                            Dokument roboczy: {BRAND_NAME} wystawia go jako
                            operator płatności
                            {document.sellerName
                                ? ` w imieniu szkoły ${document.sellerName}`
                                : ''}
                            , do czasu pełnej faktury z danymi firmowymi.
                        </p>
                    )}
                </div>
            ))}
        </PaymentSectionCard>
    );
};
