import type { Dispatch, SetStateAction } from 'react';

import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';

import { formatMoney } from '@/lib/formatters/money';

import type { PaymentComplaintSupportStatus } from './types';

interface PaymentComplaintRefundToggleProps {
    complaintUuid: string;
    createRefund: boolean;
    currency: string;
    refundableAmount: number;
    setCreateRefund: Dispatch<SetStateAction<boolean>>;
    setStatus: Dispatch<SetStateAction<PaymentComplaintSupportStatus>>;
    clearError: () => void;
}

export const PaymentComplaintRefundToggle = ({
    complaintUuid,
    createRefund,
    currency,
    refundableAmount,
    setCreateRefund,
    setStatus,
    clearError,
}: PaymentComplaintRefundToggleProps) => (
    <div className="flex items-start gap-2 rounded-lg border p-3 text-sm">
        <Checkbox
            id={`payment-complaint-create-refund-${complaintUuid}`}
            checked={createRefund}
            onCheckedChange={(value) => {
                const shouldCreateRefund = value === true;
                setCreateRefund(shouldCreateRefund);
                if (shouldCreateRefund) {
                    setStatus('RESOLVED');
                }
                clearError();
            }}
        />
        <div className="space-y-1">
            <Label
                htmlFor={`payment-complaint-create-refund-${complaintUuid}`}
                className="items-start max-sm:min-h-11"
            >
                Utwórz zwrot po zaakceptowaniu reklamacji
            </Label>
            <p className="text-muted-foreground">
                Dostępna kwota:{' '}
                {formatMoney(refundableAmount, {
                    currency,
                })}
                . Zwrot zostanie powiązany z tym zgłoszeniem.
            </p>
        </div>
    </div>
);
