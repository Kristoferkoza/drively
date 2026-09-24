import type { Dispatch, SetStateAction } from 'react';

import { SingleSelect } from '@/components/select';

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
    <SingleSelect
        id={`payment-complaint-status-${complaintUuid}`}
        label="Decyzja"
        placeholder="Wybierz status"
        options={paymentComplaintSupportStatusOptions}
        showClearOption={false}
        value={status}
        onValueChange={(value) => {
            setStatus(value as PaymentComplaintSupportStatus);
            clearError();
        }}
    />
);
