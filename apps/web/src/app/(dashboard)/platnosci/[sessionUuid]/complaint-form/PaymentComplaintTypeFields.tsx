import type { Dispatch, SetStateAction } from 'react';

import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';

import { formatMoney } from '@/lib/formatters/money';

import { complaintTypeOptions } from './complaint-type-options';
import type { PaymentComplaintType } from './types';

interface PaymentComplaintTypeFieldsProps {
    complaintType: PaymentComplaintType;
    requestedAmount: string;
    currency: string;
    maxRequestedAmount: number;
    setComplaintType: Dispatch<SetStateAction<PaymentComplaintType>>;
    setRequestedAmount: Dispatch<SetStateAction<string>>;
    clearError: () => void;
}

export const PaymentComplaintTypeFields = ({
    complaintType,
    requestedAmount,
    currency,
    maxRequestedAmount,
    setComplaintType,
    setRequestedAmount,
    clearError,
}: PaymentComplaintTypeFieldsProps) => (
    <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-2">
            <Label htmlFor="payment-complaint-type">Typ zgłoszenia</Label>
            <Select
                value={complaintType}
                onValueChange={(value) => {
                    setComplaintType(value as PaymentComplaintType);
                    clearError();
                }}
            >
                <SelectTrigger id="payment-complaint-type" className="w-full">
                    <SelectValue placeholder="Wybierz typ" />
                </SelectTrigger>
                <SelectContent>
                    {complaintTypeOptions.map((type) => (
                        <SelectItem key={type.value} value={type.value}>
                            {type.label}
                        </SelectItem>
                    ))}
                </SelectContent>
            </Select>
        </div>
        <div className="space-y-2">
            <Label htmlFor="payment-complaint-amount">
                Kwota zwrotu (opcjonalnie)
            </Label>
            <Input
                id="payment-complaint-amount"
                inputMode="decimal"
                placeholder={`Maks. ${formatMoney(maxRequestedAmount, {
                    currency,
                })}`}
                value={requestedAmount}
                onChange={(event) => {
                    setRequestedAmount(event.target.value);
                    clearError();
                }}
            />
        </div>
    </div>
);
