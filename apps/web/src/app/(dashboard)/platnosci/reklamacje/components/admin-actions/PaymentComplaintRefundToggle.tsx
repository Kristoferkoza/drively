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
            aria-labelledby={`payment-complaint-create-refund-${complaintUuid}-title`}
            aria-describedby={`payment-complaint-create-refund-${complaintUuid}-description`}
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
        {/* One label for the title and the amount below it, for the same
            reason as PreferenceSwitchRow (QA-19): the 44 px floor then rests
            on two lines of text instead of pushing the amount away from the
            title on a phone. */}
        <Label
            htmlFor={`payment-complaint-create-refund-${complaintUuid}`}
            className="flex-col items-start gap-1 max-sm:min-h-11"
        >
            <span id={`payment-complaint-create-refund-${complaintUuid}-title`}>
                Utwórz zwrot po zaakceptowaniu reklamacji
            </span>
            <span
                id={`payment-complaint-create-refund-${complaintUuid}-description`}
                className="text-muted-foreground font-normal"
            >
                Dostępna kwota:{' '}
                {formatMoney(refundableAmount, {
                    currency,
                })}
                . Zwrot zostanie powiązany z tym zgłoszeniem.
            </span>
        </Label>
    </div>
);
