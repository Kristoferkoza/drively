'use client';

import { useState, useTransition, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';

import { toast } from 'sonner';

import { Button } from '@/components/ui/button';

import type { PaymentComplaint } from '@/lib/payments/schemas';

import { PaymentComplaintDecisionFields } from './admin-actions/PaymentComplaintDecisionFields';
import { PaymentComplaintRefundAmountField } from './admin-actions/PaymentComplaintRefundAmountField';
import { PaymentComplaintRefundToggle } from './admin-actions/PaymentComplaintRefundToggle';
import { PaymentComplaintResolutionNoteField } from './admin-actions/PaymentComplaintResolutionNoteField';
import {
    canCreatePaymentComplaintRefund,
    isInvalidRefundAmount,
    parseRefundAmount,
} from './admin-actions/adminComplaintActionHelpers';
import type { PaymentComplaintSupportStatus } from './admin-actions/types';

interface PaymentComplaintAdminActionsProps {
    complaint: PaymentComplaint;
}

export const PaymentComplaintAdminActions = ({
    complaint,
}: PaymentComplaintAdminActionsProps) => {
    const router = useRouter();
    const [isPending, startTransition] = useTransition();
    const [status, setStatus] =
        useState<PaymentComplaintSupportStatus>('IN_REVIEW');
    const [resolutionNote, setResolutionNote] = useState(
        complaint.resolutionNote,
    );
    const [createRefund, setCreateRefund] = useState(false);
    const [refundAmount, setRefundAmount] = useState(
        complaint.requestedAmount ? String(complaint.requestedAmount) : '',
    );
    const [error, setError] = useState('');
    const clearError = () => setError('');
    const canCreateRefund = canCreatePaymentComplaintRefund(complaint);

    const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        clearError();

        const parsedRefundAmount = parseRefundAmount(refundAmount);

        if (
            createRefund &&
            isInvalidRefundAmount(
                parsedRefundAmount,
                complaint.refundableAmount,
            )
        ) {
            setError('Podaj kwotę zwrotu w dostępnym limicie płatności.');
            return;
        }

        startTransition(async () => {
            const response = await fetch(
                `/api/payments/admin/complaints/${complaint.uuid}/resolve`,
                {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        status,
                        resolutionNote,
                        createRefund,
                        refundAmount: createRefund ? parsedRefundAmount : null,
                    }),
                },
            );
            const data = await response.json().catch(() => null);

            if (!response.ok) {
                setError(
                    data?.message ||
                        'Nie udało się zaktualizować zgłoszenia płatności.',
                );
                return;
            }

            toast.success('Zgłoszenie płatności zostało zaktualizowane');
            router.refresh();
        });
    };

    return (
        <form
            method="post"
            className="space-y-3"
            onSubmit={handleSubmit}
            noValidate
        >
            <div className="grid gap-3 md:grid-cols-2">
                <PaymentComplaintDecisionFields
                    complaintUuid={complaint.uuid}
                    status={status}
                    setStatus={setStatus}
                    clearError={clearError}
                />
                <PaymentComplaintRefundAmountField
                    complaintUuid={complaint.uuid}
                    refundAmount={refundAmount}
                    currency={complaint.currency}
                    refundableAmount={complaint.refundableAmount}
                    createRefund={createRefund}
                    canCreateRefund={canCreateRefund}
                    setRefundAmount={setRefundAmount}
                    clearError={clearError}
                />
                <PaymentComplaintResolutionNoteField
                    complaintUuid={complaint.uuid}
                    resolutionNote={resolutionNote}
                    setResolutionNote={setResolutionNote}
                    clearError={clearError}
                />
            </div>
            {canCreateRefund && (
                <PaymentComplaintRefundToggle
                    complaintUuid={complaint.uuid}
                    createRefund={createRefund}
                    currency={complaint.currency}
                    refundableAmount={complaint.refundableAmount}
                    setCreateRefund={setCreateRefund}
                    setStatus={setStatus}
                    clearError={clearError}
                />
            )}
            {error && (
                <p className="text-danger-text text-sm font-bold">{error}</p>
            )}
            <Button
                type="submit"
                disabled={isPending}
                className="w-full sm:w-auto"
            >
                {isPending ? 'Zapisuję decyzję...' : 'Zapisz decyzję'}
            </Button>
        </form>
    );
};
