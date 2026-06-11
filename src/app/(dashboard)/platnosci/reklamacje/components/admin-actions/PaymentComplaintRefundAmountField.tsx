import type { Dispatch, SetStateAction } from 'react';

import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

import { formatMoney } from '@/lib/formatters/money';

interface PaymentComplaintRefundAmountFieldProps {
    complaintUuid: string;
    refundAmount: string;
    currency: string;
    refundableAmount: number;
    createRefund: boolean;
    canCreateRefund: boolean;
    setRefundAmount: Dispatch<SetStateAction<string>>;
    clearError: () => void;
}

export const PaymentComplaintRefundAmountField = ({
    complaintUuid,
    refundAmount,
    currency,
    refundableAmount,
    createRefund,
    canCreateRefund,
    setRefundAmount,
    clearError,
}: PaymentComplaintRefundAmountFieldProps) => (
    <div className="space-y-2">
        <Label htmlFor={`payment-complaint-refund-${complaintUuid}`}>
            Kwota zwrotu
        </Label>
        <Input
            id={`payment-complaint-refund-${complaintUuid}`}
            inputMode="decimal"
            disabled={!createRefund || !canCreateRefund}
            value={refundAmount}
            onChange={(event) => {
                setRefundAmount(event.target.value);
                clearError();
            }}
            placeholder={`Maks. ${formatMoney(refundableAmount, {
                currency,
            })}`}
        />
    </div>
);
