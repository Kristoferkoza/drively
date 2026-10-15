import type { Dispatch, Ref, SetStateAction } from 'react';

import { FieldErrorMessage } from '@/components/FieldErrorMessage';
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
    error?: string;
    ref?: Ref<HTMLInputElement>;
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
    error,
    ref,
    setRefundAmount,
    clearError,
}: PaymentComplaintRefundAmountFieldProps) => {
    const id = `payment-complaint-refund-${complaintUuid}`;

    return (
        <div className="space-y-2">
            <Label htmlFor={id}>Kwota zwrotu</Label>
            <Input
                id={id}
                ref={ref}
                inputMode="decimal"
                disabled={!createRefund || !canCreateRefund}
                value={refundAmount}
                aria-invalid={error ? true : undefined}
                aria-describedby={error ? `${id}-error` : undefined}
                onChange={(event) => {
                    setRefundAmount(event.target.value);
                    clearError();
                }}
                placeholder={`Maks. ${formatMoney(refundableAmount, {
                    currency,
                })}`}
            />
            {canCreateRefund && (
                <FieldErrorMessage id={`${id}-error`} message={error} />
            )}
        </div>
    );
};
