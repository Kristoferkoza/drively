'use client';

import { useState, useTransition, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';

import { toast } from 'sonner';

import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';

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
    const [refundType, setRefundType] = useState<
        PaymentRefund['refundType'] | ''
    >('');
    const [error, setError] = useState('');
    const [refundConfirmOpen, setRefundConfirmOpen] = useState(false);
    const clearError = () => setError('');
    const canCreateRefund = canCreatePaymentComplaintRefund(complaint);

    const submitDecision = () => {
        const parsedRefundAmount = parseRefundAmount(refundAmount);

        startTransition(async () => {
            const response = await fetch(
                webApiRoutes.resolveComplaint.format({
                    complaintUuid: complaint.uuid,
                }),
                {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        status,
                        resolutionNote,
                        createRefund,
                        refundAmount: createRefund ? parsedRefundAmount : null,
                        refundType: createRefund ? refundType : null,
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

        if (createRefund && !refundType) {
            setError('Wybierz typ zwrotu.');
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
                        setRefundAmount={setRefundAmount}
                        clearError={clearError}
                    />
                    {canCreateRefund && (
                        <PaymentComplaintRefundTypeField
                            complaintUuid={complaint.uuid}
                            refundType={refundType}
                            disabled={!createRefund}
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
            <AlertDialog
                open={refundConfirmOpen}
                onOpenChange={setRefundConfirmOpen}
            >
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>
                            Utworzyć zwrot środków?
                        </AlertDialogTitle>
                        <AlertDialogDescription>
                            Zwrot na kwotę{' '}
                            {formatMoney(parseRefundAmount(refundAmount) ?? 0, {
                                currency: complaint.currency,
                            })}{' '}
                            trafi do płatnika i nie można go cofnąć.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Wróć do decyzji</AlertDialogCancel>
                        <AlertDialogAction
                            onClick={() => {
                                setRefundConfirmOpen(false);
                                submitDecision();
                            }}
                        >
                            Utwórz zwrot
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    );
};
