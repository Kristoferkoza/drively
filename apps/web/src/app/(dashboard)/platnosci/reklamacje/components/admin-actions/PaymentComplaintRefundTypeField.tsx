import type { Dispatch, SetStateAction } from 'react';

import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';

import type { PaymentRefund } from '@/lib/payments/schemas';

import { paymentComplaintRefundTypeOptions } from './refund-type-options';

interface PaymentComplaintRefundTypeFieldProps {
    complaintUuid: string;
    refundType: PaymentRefund['refundType'] | '';
    disabled: boolean;
    setRefundType: Dispatch<SetStateAction<PaymentRefund['refundType'] | ''>>;
    clearError: () => void;
}

export const PaymentComplaintRefundTypeField = ({
    complaintUuid,
    refundType,
    disabled,
    setRefundType,
    clearError,
}: PaymentComplaintRefundTypeFieldProps) => (
    <div className="space-y-2">
        <Label htmlFor={`payment-complaint-refund-type-${complaintUuid}`}>
            Typ zwrotu
        </Label>
        <Select
            value={refundType}
            disabled={disabled}
            onValueChange={(value) => {
                setRefundType(value as PaymentRefund['refundType']);
                clearError();
            }}
        >
            <SelectTrigger
                id={`payment-complaint-refund-type-${complaintUuid}`}
            >
                <SelectValue placeholder="Wybierz typ zwrotu" />
            </SelectTrigger>
            <SelectContent>
                {paymentComplaintRefundTypeOptions.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                        {option.label}
                    </SelectItem>
                ))}
            </SelectContent>
        </Select>
    </div>
);
