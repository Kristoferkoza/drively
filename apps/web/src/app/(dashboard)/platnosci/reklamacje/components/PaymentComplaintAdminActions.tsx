'use client';

import {
    useEffect,
    useRef,
    useState,
    useTransition,
    type SubmitEvent,
} from 'react';
import { useRouter } from 'next/navigation';

import { toast } from 'sonner';

import { ConfirmDialog } from '@/components/ConfirmDialog';
import { Button } from '@/components/ui/button';

import { postToApiRoute } from '@/lib/api-route-request';
import { formatMoney } from '@/lib/formatters/money';
import type { PaymentComplaint, PaymentRefund } from '@/lib/payments/schemas';
import { webApiRoutes } from '@/lib/routes';

import { PaymentComplaintDecisionFields } from './admin-actions/PaymentComplaintDecisionFields';
import { PaymentComplaintRefundAmountField } from './admin-actions/PaymentComplaintRefundAmountField';
import { PaymentComplaintRefundToggle } from './admin-actions/PaymentComplaintRefundToggle';
import { PaymentComplaintRefundTypeField } from './admin-actions/PaymentComplaintRefundTypeField';
import { PaymentComplaintResolutionNoteField } from './admin-actions/PaymentComplaintResolutionNoteField';
import {
    canCreatePaymentComplaintRefund,
    isInvalidRefundAmount,
    parseRefundAmount,
} from './admin-actions/admin-complaint-action-helpers';
import type { PaymentComplaintSupportStatus } from './admin-actions/types';

interface RefundFieldError {
    field: 'refundAmount' | 'refundType';
    message: string;
}

interface PaymentComplaintAdminActionsProps {
    complaint: PaymentComplaint;
}

export const PaymentComplaintAdminActions = ({
    complaint,
}: PaymentComplaintAdminActionsProps) => {
    const router = useRouter();
    const [isPending, startTransition] = useTransition();
    // The form renders only for an open complaint: IN_REVIEW is its status, or the step after NEW.
    const [status, setStatus] =
        useState<PaymentComplaintSupportStatus>('IN_REVIEW');
    const [resolutionNote, setResolutionNote] = useState(
        complaint.resolutionNote,
    );
    const [createRefund, setCreateRefund] = useState(false);
    const [refundAmount, setRefundAmount] = useState(
        complaint.requestedAmount ? String(complaint.requestedAmount) : '',
    );
    const [refundType, setRefundType] = useState<
        PaymentRefund['refundType'] | ''
    >('');
    const [error, setError] = useState('');
    const [fieldError, setFieldError] = useState<RefundFieldError | null>(null);
    const refundAmountRef = useRef<HTMLInputElement>(null);
    const refundTypeRef = useRef<HTMLButtonElement>(null);
    const [refundConfirmOpen, setRefundConfirmOpen] = useState(false);
    const clearError = () => {
        setError('');
        setFieldError(null);
    };

    // A new object per refusal, so submitting the same mistake twice still moves focus to the field.
    useEffect(() => {
        if (fieldError?.field === 'refundAmount')
            refundAmountRef.current?.focus();
        if (fieldError?.field === 'refundType') refundTypeRef.current?.focus();
    }, [fieldError]);
    const canCreateRefund = canCreatePaymentComplaintRefund(complaint);

    const submitDecision = () => {
        const parsedRefundAmount = parseRefundAmount(refundAmount);

        startTransition(async () => {
            const result = await postToApiRoute(
                webApiRoutes.resolveComplaint.format({
                    complaintUuid: complaint.uuid,
                }),
                {
                    status,
                    resolutionNote,
                    createRefund,
                    refundAmount: createRefund ? parsedRefundAmount : null,
                    refundType: createRefund ? refundType : null,
                },
                'Nie udało się zaktualizować zgłoszenia płatności.',
            );

            if (!result.ok) {
                setError(result.message);
                return;
            }

            toast.success('Zgłoszenie płatności zostało zaktualizowane');
            router.refresh();
        });
    };

    const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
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
            setFieldError({
                field: 'refundAmount',
                // Short enough for one line at 390 px, the height reserved under the field.
                message: `Podaj kwotę od ${formatMoney(1, {
                    currency: complaint.currency,
                })} do ${formatMoney(complaint.refundableAmount, {
                    currency: complaint.currency,
                })}.`,
            });
            return;
        }

        if (createRefund && !refundType) {
            setFieldError({
                field: 'refundType',
                message: 'Wybierz typ zwrotu.',
            });
            return;
        }

        // A refund sends real money back to the payer and cannot be undone, so
        // it is confirmed before the request goes out; a plain status change is
        // not gated.
        if (createRefund) {
            setRefundConfirmOpen(true);
            return;
        }

        submitDecision();
    };

    return (
        <>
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
                        error={
                            fieldError?.field === 'refundAmount'
                                ? fieldError.message
                                : undefined
                        }
                        ref={refundAmountRef}
                        setRefundAmount={setRefundAmount}
                        clearError={clearError}
                    />
                    {canCreateRefund && (
                        <PaymentComplaintRefundTypeField
                            complaintUuid={complaint.uuid}
                            refundType={refundType}
                            disabled={!createRefund}
                            error={
                                fieldError?.field === 'refundType'
                                    ? fieldError.message
                                    : undefined
                            }
                            ref={refundTypeRef}
                            setRefundType={setRefundType}
                            clearError={clearError}
                        />
                    )}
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
                    <p className="text-danger-text text-sm font-bold">
                        {error}
                    </p>
                )}
                <Button
                    type="submit"
                    disabled={isPending}
                    className="w-full sm:w-auto"
                >
                    {isPending
                        ? 'Zapisuję decyzję...'
                        : createRefund
                          ? 'Zapisz decyzję i utwórz zwrot'
                          : 'Zapisz decyzję'}
                </Button>
            </form>
            <ConfirmDialog
                open={refundConfirmOpen}
                onOpenChange={setRefundConfirmOpen}
                title="Utworzyć zwrot środków?"
                description={`Zwrot na kwotę ${formatMoney(
                    parseRefundAmount(refundAmount) ?? 0,
                    {
                        currency: complaint.currency,
                    },
                )} trafi do płatnika i nie można go cofnąć.`}
                cancelLabel="Wróć do decyzji"
                confirmLabel="Utwórz zwrot"
                onConfirm={() => {
                    setRefundConfirmOpen(false);
                    submitDecision();
                }}
            />
        </>
    );
};
