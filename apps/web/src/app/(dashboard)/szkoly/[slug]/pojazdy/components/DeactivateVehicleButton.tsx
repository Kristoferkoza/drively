'use client';

import { useTransition } from 'react';
import { useRouter } from 'next/navigation';

import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';

import { deactivateSchoolVehicle } from '../lib/actions';

interface DeactivateVehicleButtonProps {
    schoolSlug: string;
    vehicleUuid: string;
    disabled?: boolean;
}

export const DeactivateVehicleButton = ({
    schoolSlug,
    vehicleUuid,
    disabled = false,
}: DeactivateVehicleButtonProps) => {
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
                    const result = await deactivateSchoolVehicle(
                        schoolSlug,
                        vehicleUuid,
                    );
                    if (result.success) {
                        toast.success(
                            result.message ?? 'Pojazd został wycofany.',
                        );
                        router.refresh();
                    } else {
                        toast.error(
                            result.message ?? 'Nie udało się wycofać pojazdu.',
                        );
                    }
                });
            }}
        >
            Wycofaj
            {pending && <Spinner />}
        </Button>
    );
};
