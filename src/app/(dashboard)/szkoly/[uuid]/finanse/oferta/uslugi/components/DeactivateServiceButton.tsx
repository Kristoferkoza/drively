'use client';

import { useTransition } from 'react';
import { useRouter } from 'next/navigation';

import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';

import { deactivateSchoolService } from '../lib/actions';

interface DeactivateServiceButtonProps {
    schoolUuid: string;
    serviceUuid: string;
    disabled?: boolean;
}

export const DeactivateServiceButton = ({
    schoolUuid,
    serviceUuid,
    disabled = false,
}: DeactivateServiceButtonProps) => {
    const router = useRouter();
    const [pending, startTransition] = useTransition();

    return (
        <Button
            type="button"
            variant="destructive"
            size="sm"
            disabled={disabled || pending}
            onClick={() => {
                startTransition(async () => {
                    const result = await deactivateSchoolService(
                        schoolUuid,
                        serviceUuid,
                    );
                    if (result.success) {
                        toast.success(
                            result.message ?? 'Usługa została dezaktywowana.',
                        );
                        router.refresh();
                    } else {
                        toast.error(
                            result.message ??
                                'Nie udało się dezaktywować usługi.',
                        );
                    }
                });
            }}
        >
            Dezaktywuj
            {pending && <Spinner />}
        </Button>
    );
};
