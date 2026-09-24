import type { Dispatch, SetStateAction } from 'react';

import { SingleSelect } from '@/components/select';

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
    <SingleSelect
        id={`payment-complaint-refund-type-${complaintUuid}`}
        label="Typ zwrotu"
        placeholder="Wybierz typ zwrotu"
        options={paymentComplaintRefundTypeOptions}
        showClearOption={false}
        value={refundType}
        disabled={disabled}
        onValueChange={(value) => {
            setRefundType(value as PaymentRefund['refundType']);
            clearError();
        }}
    />
);
