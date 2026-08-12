'use client';

import { useTransition } from 'react';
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

    // Retiring a vehicle pulls it out of the fleet and can collide with lessons
    // already booked on it, so it asks first rather than acting on a single
    // click (DESIGN.md: a destructive action names its effect and confirms).
    return (
        <AlertDialog>
            <AlertDialogTrigger asChild>
                <Button
                    type="button"
                    variant="destructive"
                    size="sm"
                    disabled={disabled || pending}
                >
                    Wycofaj
                    {pending && <Spinner />}
                </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
                <AlertDialogHeader>
                    <AlertDialogTitle>Wycofać pojazd z floty?</AlertDialogTitle>
                    <AlertDialogDescription>
                        Pojazd zniknie z floty i nie będzie można go wybrać do
                        nowych jazd. Zaplanowane jazdy na tym pojeździe mogą
                        wymagać ręcznej korekty.
                    </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                    <AlertDialogCancel>Anuluj</AlertDialogCancel>
                    <AlertDialogAction
                        onClick={() => {
                            startTransition(async () => {
                                const result = await deactivateSchoolVehicle(
                                    schoolSlug,
                                    vehicleUuid,
                                );
                                if (result.success) {
                                    toast.success(
                                        result.message ??
                                            'Pojazd został wycofany.',
                                    );
                                    router.refresh();
                                } else {
                                    toast.error(
                                        result.message ??
                                            'Nie udało się wycofać pojazdu.',
                                    );
                                }
                            });
                        }}
                    >
                        Wycofaj pojazd
                    </AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    );
};
