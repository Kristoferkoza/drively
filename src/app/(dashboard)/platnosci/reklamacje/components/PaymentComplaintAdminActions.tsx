'use client';

import { useState, useTransition, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';

import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';

import { formatMoney } from '@/lib/formatters/money';
import type { PaymentComplaint } from '@/lib/payments/schemas';

type PaymentComplaintSupportStatus = Extract<
    PaymentComplaint['status'],
    'IN_REVIEW' | 'RESOLVED' | 'REJECTED' | 'CANCELLED'
>;

const statusOptions = [
    { value: 'IN_REVIEW', label: 'Przenieś do weryfikacji' },
    { value: 'RESOLVED', label: 'Oznacz jako rozwiązane' },
    { value: 'REJECTED', label: 'Odrzuć zgłoszenie' },
    { value: 'CANCELLED', label: 'Anuluj zgłoszenie' },
] as const satisfies readonly {
    value: PaymentComplaintSupportStatus;
    label: string;
}[];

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
        complaint.requestedAmount
            ? (complaint.requestedAmount / 100).toFixed(2)
            : '',
    );
    const [error, setError] = useState('');
    const canCreateRefund =
        complaint.complaintType === 'REFUND_REQUEST' &&
        complaint.refund == null &&
        complaint.refundableAmount > 0;

    const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setError('');

        const normalizedAmount = refundAmount.trim().replace(',', '.');
        const parsedRefundAmount = normalizedAmount
            ? Math.round(Number(normalizedAmount) * 100)
            : null;

        if (
            createRefund &&
            (parsedRefundAmount == null ||
                !Number.isFinite(parsedRefundAmount) ||
                parsedRefundAmount <= 0 ||
                parsedRefundAmount > complaint.refundableAmount)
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
        <form className="space-y-3" onSubmit={handleSubmit} noValidate>
            <div className="grid gap-3 md:grid-cols-2">
                <div className="space-y-2">
                    <Label
                        htmlFor={`payment-complaint-status-${complaint.uuid}`}
                    >
                        Decyzja
                    </Label>
                    <Select
                        value={status}
                        onValueChange={(value) => {
                            setStatus(value as PaymentComplaintSupportStatus);
                            setError('');
                        }}
                    >
                        <SelectTrigger
                            id={`payment-complaint-status-${complaint.uuid}`}
                        >
                            <SelectValue placeholder="Wybierz status" />
                        </SelectTrigger>
                        <SelectContent>
                            {statusOptions.map((option) => (
                                <SelectItem
                                    key={option.value}
                                    value={option.value}
                                >
                                    {option.label}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>
                <div className="space-y-2">
                    <Label
                        htmlFor={`payment-complaint-refund-${complaint.uuid}`}
                    >
                        Kwota zwrotu
                    </Label>
                    <Input
                        id={`payment-complaint-refund-${complaint.uuid}`}
                        inputMode="decimal"
                        disabled={!createRefund || !canCreateRefund}
                        value={refundAmount}
                        onChange={(event) => {
                            setRefundAmount(event.target.value);
                            setError('');
                        }}
                        placeholder={`Maks. ${formatMoney(
                            complaint.refundableAmount,
                            {
                                currency: complaint.currency,
                            },
                        )}`}
                    />
                </div>
            </div>
            <div className="space-y-2">
                <Label htmlFor={`payment-complaint-note-${complaint.uuid}`}>
                    Notatka decyzji
                </Label>
                <Textarea
                    id={`payment-complaint-note-${complaint.uuid}`}
                    maxLength={4000}
                    value={resolutionNote}
                    onChange={(event) => {
                        setResolutionNote(event.target.value);
                        setError('');
                    }}
                    placeholder="Krótko opisz decyzję zespołu obsługi albo dalsze kroki."
                />
            </div>
            {canCreateRefund && (
                <div className="flex items-start gap-2 rounded-lg border p-3 text-sm">
                    <Checkbox
                        id={`payment-complaint-create-refund-${complaint.uuid}`}
                        checked={createRefund}
                        onCheckedChange={(value) => {
                            const shouldCreateRefund = value === true;
                            setCreateRefund(shouldCreateRefund);
                            if (shouldCreateRefund) {
                                setStatus('RESOLVED');
                            }
                            setError('');
                        }}
                    />
                    <div className="space-y-1">
                        <Label
                            htmlFor={`payment-complaint-create-refund-${complaint.uuid}`}
                        >
                            Utwórz zwrot po zaakceptowaniu reklamacji
                        </Label>
                        <p className="text-muted-foreground">
                            Dostępna kwota:{' '}
                            {formatMoney(complaint.refundableAmount, {
                                currency: complaint.currency,
                            })}
                            . System powiąże zwrot z tym zgłoszeniem.
                        </p>
                    </div>
                </div>
            )}
            {error && (
                <p className="text-destructive text-sm font-bold">{error}</p>
            )}
            <Button type="submit" disabled={isPending}>
                {isPending ? 'Zapisuję decyzję...' : 'Zapisz decyzję'}
            </Button>
        </form>
    );
};
