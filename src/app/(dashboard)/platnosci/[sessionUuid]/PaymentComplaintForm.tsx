'use client';

import { useState, useTransition, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';

import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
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

const complaintTypes = [
    { value: 'REFUND_REQUEST', label: 'Prośba o zwrot' },
    { value: 'ACCESS_PROBLEM', label: 'Problem z dostępem' },
    { value: 'INVOICE_REQUEST', label: 'Dokument sprzedaży' },
    { value: 'OTHER', label: 'Inna sprawa' },
] as const;

type PaymentComplaintType = (typeof complaintTypes)[number]['value'];

interface PaymentComplaintFormProps {
    sessionUuid: string;
    currency: string;
    maxRequestedAmount: number;
}

export const PaymentComplaintForm = ({
    sessionUuid,
    currency,
    maxRequestedAmount,
}: PaymentComplaintFormProps) => {
    const router = useRouter();
    const [isPending, startTransition] = useTransition();
    const [complaintType, setComplaintType] =
        useState<PaymentComplaintType>('REFUND_REQUEST');
    const [subject, setSubject] = useState('');
    const [message, setMessage] = useState('');
    const [contactEmail, setContactEmail] = useState('');
    const [requestedAmount, setRequestedAmount] = useState('');
    const [error, setError] = useState('');

    const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setError('');

        const normalizedAmount = requestedAmount.trim().replace(',', '.');
        const amount = normalizedAmount
            ? Math.max(0, Math.round(Number(normalizedAmount) * 100))
            : null;

        if (
            amount !== null &&
            (!Number.isFinite(amount) || amount > maxRequestedAmount)
        ) {
            setError(
                'Podaj prawidłową kwotę nie większą niż wartość płatności.',
            );
            return;
        }

        startTransition(async () => {
            const response = await fetch(
                `/api/payments/checkout-sessions/${sessionUuid}/complaints`,
                {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        complaintType,
                        subject,
                        message,
                        contactEmail: contactEmail.trim() || undefined,
                        requestedAmount: amount,
                    }),
                },
            );
            const data = await response.json().catch(() => null);

            if (!response.ok) {
                setError(
                    data?.message ||
                        'Nie udało się wysłać zgłoszenia płatności.',
                );
                return;
            }

            toast.success('Zgłoszenie płatności zostało wysłane');
            setSubject('');
            setMessage('');
            setContactEmail('');
            setRequestedAmount('');
            setComplaintType('REFUND_REQUEST');
            router.refresh();
        });
    };

    return (
        <form className="space-y-4" onSubmit={handleSubmit} noValidate>
            <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-2">
                    <Label htmlFor="payment-complaint-type">
                        Typ zgłoszenia
                    </Label>
                    <Select
                        value={complaintType}
                        onValueChange={(value) => {
                            setComplaintType(value as PaymentComplaintType);
                            setError('');
                        }}
                    >
                        <SelectTrigger
                            id="payment-complaint-type"
                            className="w-full"
                        >
                            <SelectValue placeholder="Wybierz typ" />
                        </SelectTrigger>
                        <SelectContent>
                            {complaintTypes.map((type) => (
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
                        placeholder={`Maks. ${(maxRequestedAmount / 100).toFixed(2)} ${currency}`}
                        value={requestedAmount}
                        onChange={(event) => {
                            setRequestedAmount(event.target.value);
                            setError('');
                        }}
                    />
                </div>
            </div>
            <div className="space-y-2">
                <Label htmlFor="payment-complaint-subject">Temat</Label>
                <Input
                    id="payment-complaint-subject"
                    maxLength={160}
                    value={subject}
                    onChange={(event) => {
                        setSubject(event.target.value);
                        setError('');
                    }}
                    placeholder="Np. Brak dostępu po opłaceniu"
                    required
                />
            </div>
            <div className="space-y-2">
                <Label htmlFor="payment-complaint-message">Opis sprawy</Label>
                <Textarea
                    id="payment-complaint-message"
                    minLength={20}
                    maxLength={4000}
                    value={message}
                    onChange={(event) => {
                        setMessage(event.target.value);
                        setError('');
                    }}
                    placeholder="Opisz, co się stało, jakiej płatności dotyczy zgłoszenie i jakiej reakcji oczekujesz."
                    required
                />
            </div>
            <div className="space-y-2">
                <Label htmlFor="payment-complaint-email">
                    E-mail kontaktowy (opcjonalnie)
                </Label>
                <Input
                    id="payment-complaint-email"
                    type="email"
                    value={contactEmail}
                    onChange={(event) => {
                        setContactEmail(event.target.value);
                        setError('');
                    }}
                    placeholder="Gdy odpowiedź ma trafić na inny adres"
                />
            </div>
            {error && (
                <p className="text-destructive text-sm font-bold">{error}</p>
            )}
            <Button type="submit" disabled={isPending}>
                {isPending ? 'Wysyłam zgłoszenie...' : 'Wyślij zgłoszenie'}
            </Button>
        </form>
    );
};
