'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';

import { toast } from 'sonner';

import { ConfirmDialog } from '@/components/ConfirmDialog';
import { Button } from '@/components/ui/button';

import { postToApiRoute } from '@/lib/api-route-request';
import type { PaymentComplaint } from '@/lib/payments/schemas';
import { webApiRoutes } from '@/lib/routes';

interface PaymentComplaintReopenButtonProps {
    complaint: PaymentComplaint;
}

export const PaymentComplaintReopenButton = ({
    complaint,
}: PaymentComplaintReopenButtonProps) => {
    const router = useRouter();
    const [error, setError] = useState('');
    const [isPending, startTransition] = useTransition();

    const handleReopen = () => {
        setError('');
        startTransition(async () => {
            const result = await postToApiRoute(
                webApiRoutes.reopenComplaint.format({
                    complaintUuid: complaint.uuid,
                }),
                undefined,
                'Nie udało się otworzyć reklamacji ponownie.',
            );

            if (!result.ok) {
                setError(result.message);
                return;
            }

            toast.success('Reklamacja wróciła do weryfikacji');
            router.refresh();
        });
    };

    return (
        <div className="space-y-2">
            <ConfirmDialog
                trigger={
                    <Button
                        type="button"
                        variant="outline"
                        disabled={isPending}
                        className="w-full sm:w-auto"
                    >
                        {isPending ? 'Otwieram sprawę...' : 'Otwórz ponownie'}
                    </Button>
                }
                title="Otworzyć reklamację ponownie?"
                description="Sprawa wróci do weryfikacji, a płatnik dostanie powiadomienie. Notatkę nowej decyzji napiszesz od początku."
                cancelLabel="Zostaw zamkniętą"
                confirmLabel="Otwórz ponownie"
                onConfirm={handleReopen}
            />
            {error && (
                <p className="text-danger-text text-sm font-bold">{error}</p>
            )}
        </div>
    );
};
