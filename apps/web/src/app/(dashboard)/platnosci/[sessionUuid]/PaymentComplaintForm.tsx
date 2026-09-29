'use client';

import { useState, useTransition, type SubmitEvent } from 'react';
import { useRouter } from 'next/navigation';

import { toast } from 'sonner';

import { Button } from '@/components/ui/button';

import { postToApiRoute } from '@/lib/api-route-request';
import { webApiRoutes } from '@/lib/routes';

import { PaymentComplaintContactField } from './complaint-form/PaymentComplaintContactField';
import { PaymentComplaintContentFields } from './complaint-form/PaymentComplaintContentFields';
import { PaymentComplaintTypeFields } from './complaint-form/PaymentComplaintTypeFields';
import {
    isInvalidRequestedAmount,
    parseRequestedAmount,
} from './complaint-form/complaint-form-helpers';
import type { PaymentComplaintType } from './complaint-form/types';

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
    const clearError = () => setError('');

    const resetForm = () => {
        setSubject('');
        setMessage('');
        setContactEmail('');
        setRequestedAmount('');
        setComplaintType('REFUND_REQUEST');
    };

    const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
        event.preventDefault();
        clearError();

        const amount = parseRequestedAmount(requestedAmount);

        if (isInvalidRequestedAmount(amount, maxRequestedAmount)) {
            setError(
                'Podaj prawidłową kwotę nie większą niż wartość płatności.',
            );
            return;
        }

        startTransition(async () => {
            const result = await postToApiRoute(
                webApiRoutes.sessionComplaints.format({ sessionUuid }),
                {
                    complaintType,
                    subject,
                    message,
                    contactEmail: contactEmail.trim() || undefined,
                    requestedAmount: amount,
                },
                'Nie udało się wysłać zgłoszenia płatności.',
            );

            if (!result.ok) {
                setError(result.message);
                return;
            }

            toast.success('Zgłoszenie płatności zostało wysłane');
            resetForm();
            router.refresh();
        });
    };

    return (
        <form
            method="post"
            className="space-y-4"
            onSubmit={handleSubmit}
            noValidate
        >
            <PaymentComplaintTypeFields
                complaintType={complaintType}
                requestedAmount={requestedAmount}
                currency={currency}
                maxRequestedAmount={maxRequestedAmount}
                setComplaintType={setComplaintType}
                setRequestedAmount={setRequestedAmount}
                clearError={clearError}
            />
            <PaymentComplaintContentFields
                subject={subject}
                message={message}
                setSubject={setSubject}
                setMessage={setMessage}
                clearError={clearError}
            />
            <PaymentComplaintContactField
                contactEmail={contactEmail}
                setContactEmail={setContactEmail}
                clearError={clearError}
            />
            {error && (
                <p className="text-danger-text text-sm font-bold">{error}</p>
            )}
            <Button
                type="submit"
                disabled={isPending}
                className="w-full sm:w-auto"
            >
                {isPending ? 'Wysyłam zgłoszenie...' : 'Wyślij zgłoszenie'}
            </Button>
        </form>
    );
};
