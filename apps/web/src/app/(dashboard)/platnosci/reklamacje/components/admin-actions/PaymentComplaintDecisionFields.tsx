import type { Dispatch, SetStateAction } from 'react';

import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';

import { paymentComplaintSupportStatusOptions } from './status-options';
import type { PaymentComplaintSupportStatus } from './types';

interface PaymentComplaintDecisionFieldsProps {
    complaintUuid: string;
    status: PaymentComplaintSupportStatus;
    setStatus: Dispatch<SetStateAction<PaymentComplaintSupportStatus>>;
    clearError: () => void;
}

export const PaymentComplaintDecisionFields = ({
    complaintUuid,
    status,
    setStatus,
    clearError,
}: PaymentComplaintDecisionFieldsProps) => (
    <div className="space-y-2">
        <Label htmlFor={`payment-complaint-status-${complaintUuid}`}>
            Decyzja
        </Label>
        <Select
            value={status}
            onValueChange={(value) => {
                setStatus(value as PaymentComplaintSupportStatus);
                clearError();
            }}
        >
            <SelectTrigger id={`payment-complaint-status-${complaintUuid}`}>
                <SelectValue placeholder="Wybierz status" />
            </SelectTrigger>
            <SelectContent>
                {paymentComplaintSupportStatusOptions.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                        {option.label}
                    </SelectItem>
                ))}
            </SelectContent>
        </Select>
    </div>
);
