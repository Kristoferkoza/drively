'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';

import { toast } from 'sonner';

import { ConfirmDialog } from '@/components/ConfirmDialog';
import { Button } from '@/components/ui/button';

import { postToApiRoute } from '@/lib/api-route-request';
import { webApiRoutes } from '@/lib/routes';

interface PaymentComplaintCancelButtonProps {
    sessionUuid: string;
    complaintUuid: string;
}

export const PaymentComplaintCancelButton = ({
    sessionUuid,
    complaintUuid,
}: PaymentComplaintCancelButtonProps) => {
    const router = useRouter();
    const [error, setError] = useState('');
    const [isPending, startTransition] = useTransition();

    const handleCancel = () => {
        setError('');
        startTransition(() => {
            void (async () => {
                const result = await postToApiRoute(
                    webApiRoutes.cancelComplaint.format({
                        sessionUuid,
                        complaintUuid,
                    }),
                    undefined,
                    'Nie udało się anulować zgłoszenia płatności.',
                );

                if (!result.ok) {
                    setError(result.message);
                    return;
                }

                toast.success('Zgłoszenie płatności zostało anulowane');
                router.refresh();
            })();
        });
    };

    return (
        <div className="mt-3 space-y-2">
            <ConfirmDialog
                variant="destructive"
                trigger={
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={isPending}
                    >
                        {isPending
                            ? 'Anuluję zgłoszenie...'
                            : 'Anuluj zgłoszenie'}
                    </Button>
                }
                title="Wycofać zgłoszenie płatności?"
                description="Zgłoszenie zostanie zamknięte i przestanie czekać na decyzję szkoły. Jeśli sprawa nadal jest aktualna, trzeba będzie złożyć nowe zgłoszenie."
                cancelLabel="Zostaw zgłoszenie"
                confirmLabel="Anuluj zgłoszenie"
                onConfirm={handleCancel}
            />
            {error && (
                <p className="text-danger-text text-xs font-bold">{error}</p>
            )}
        </div>
    );
};
