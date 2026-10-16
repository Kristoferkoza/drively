import type { Dispatch, Ref, SetStateAction } from 'react';

import { FieldErrorMessage } from '@/components/FieldErrorMessage';
import { SingleSelect } from '@/components/select';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

import { formatMoney } from '@/lib/formatters/money';

import { complaintTypeOptions } from './complaint-type-options';
import type { PaymentComplaintType } from './types';

interface PaymentComplaintTypeFieldsProps {
    complaintType: PaymentComplaintType;
    requestedAmount: string;
    currency: string;
    maxRequestedAmount: number;
    amountError?: string;
    amountRef?: Ref<HTMLInputElement>;
    setComplaintType: Dispatch<SetStateAction<PaymentComplaintType>>;
    setRequestedAmount: Dispatch<SetStateAction<string>>;
    clearError: () => void;
}

export const PaymentComplaintTypeFields = ({
    complaintType,
    requestedAmount,
    currency,
    maxRequestedAmount,
    amountError,
    amountRef,
    setComplaintType,
    setRequestedAmount,
    clearError,
}: PaymentComplaintTypeFieldsProps) => (
    <div className="grid gap-3 sm:grid-cols-2">
        <SingleSelect
            id="payment-complaint-type"
            label="Typ zgłoszenia"
            placeholder="Wybierz typ"
            options={complaintTypeOptions}
            showClearOption={false}
            value={complaintType}
            onValueChange={(value) => {
                setComplaintType(value as PaymentComplaintType);
                clearError();
            }}
        />
        <div className="space-y-2">
            <Label htmlFor="payment-complaint-amount">
                Kwota zwrotu (opcjonalnie)
            </Label>
            <Input
                id="payment-complaint-amount"
                ref={amountRef}
                inputMode="decimal"
                aria-invalid={amountError ? true : undefined}
                aria-describedby={
                    amountError ? 'payment-complaint-amount-error' : undefined
                }
                placeholder={`Maks. ${formatMoney(maxRequestedAmount, {
                    currency,
                })}`}
                value={requestedAmount}
                onChange={(event) => {
                    setRequestedAmount(event.target.value);
                    clearError();
                }}
            />
            <FieldErrorMessage
                id="payment-complaint-amount-error"
                message={amountError}
            />
        </div>
    </div>
);
