'use client';

import { useState, useTransition } from 'react';

import { useRouter } from 'next/navigation';

import { Button } from '@/components/ui/button';

import { requestSchoolPayoutAction } from '../lib/actions';

interface PayoutRequestButtonProps {
    schoolUuid: string;
    disabled?: boolean;
}

export const PayoutRequestButton = ({
    schoolUuid,
    disabled = false,
}: PayoutRequestButtonProps) => {
    const router = useRouter();
    const [isPending, startTransition] = useTransition();
    const [message, setMessage] = useState('');
    const [error, setError] = useState('');

    const requestPayout = () => {
        setMessage('');
        setError('');

        startTransition(async () => {
            const result = await requestSchoolPayoutAction(schoolUuid);
            if (!result.success) {
                setError(result.message);
                return;
            }

            setMessage(result.message);
            router.refresh();
        });
    };

    return (
        <div className="space-y-2">
            <Button
                type="button"
                disabled={disabled || isPending}
                onClick={requestPayout}
            >
                Złóż wniosek o wypłatę
            </Button>
            {message && <p className="text-sm text-green-700">{message}</p>}
            {error && (
                <p className="text-destructive text-sm font-bold">{error}</p>
            )}
        </div>
    );
};
