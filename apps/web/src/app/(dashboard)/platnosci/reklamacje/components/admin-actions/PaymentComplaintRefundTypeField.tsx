import type { Dispatch, Ref, SetStateAction } from 'react';

import { FieldErrorMessage } from '@/components/FieldErrorMessage';
import { SingleSelect } from '@/components/select';

import type { PaymentRefund } from '@/lib/payments/schemas';

import { paymentComplaintRefundTypeOptions } from './refund-type-options';

interface PaymentComplaintRefundTypeFieldProps {
    complaintUuid: string;
    refundType: PaymentRefund['refundType'] | '';
    disabled: boolean;
    error?: string;
    ref?: Ref<HTMLButtonElement>;
    setRefundType: Dispatch<SetStateAction<PaymentRefund['refundType'] | ''>>;
    clearError: () => void;
}

export const PaymentComplaintRefundTypeField = ({
    complaintUuid,
    refundType,
    disabled,
    error,
    ref,
    setRefundType,
    clearError,
}: PaymentComplaintRefundTypeFieldProps) => {
    const id = `payment-complaint-refund-type-${complaintUuid}`;

    return (
        <div className="grid gap-2">
            <SingleSelect
                id={id}
                ref={ref}
                label="Typ zwrotu"
                placeholder="Wybierz typ zwrotu"
                options={paymentComplaintRefundTypeOptions}
                showClearOption={false}
                value={refundType}
                disabled={disabled}
                aria-invalid={error ? true : undefined}
                aria-describedby={error ? `${id}-error` : undefined}
                onValueChange={(value) => {
                    setRefundType(value as PaymentRefund['refundType']);
                    clearError();
                }}
            />
            <FieldErrorMessage id={`${id}-error`} message={error} />
        </div>
    );
};
