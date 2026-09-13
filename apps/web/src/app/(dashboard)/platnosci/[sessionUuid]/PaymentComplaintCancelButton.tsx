'use client';

import { useState, useTransition } from 'react';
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
    AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';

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
                const response = await fetch(
                    webApiRoutes.cancelComplaint.format({
                        sessionUuid,
                        complaintUuid,
                    }),
                    { method: 'POST' },
                );
                const data = await response.json().catch(() => null);

                if (!response.ok) {
                    setError(
                        data?.message ||
                            'Nie udało się anulować zgłoszenia płatności.',
                    );
                    return;
                }

                toast.success('Zgłoszenie płatności zostało anulowane');
                router.refresh();
            })();
        });
    };

    return (
        <div className="mt-3 space-y-2">
            <AlertDialog>
                <AlertDialogTrigger asChild>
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
                </AlertDialogTrigger>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>
                            Wycofać zgłoszenie płatności?
                        </AlertDialogTitle>
                        <AlertDialogDescription>
                            Zgłoszenie zostanie zamknięte i przestanie czekać na
                            decyzję szkoły. Jeśli sprawa nadal jest aktualna,
                            trzeba będzie złożyć nowe zgłoszenie.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Zostaw zgłoszenie</AlertDialogCancel>
                        <AlertDialogAction onClick={handleCancel}>
                            Anuluj zgłoszenie
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
            {error && (
                <p className="text-danger-text text-xs font-bold">{error}</p>
            )}
        </div>
    );
};
