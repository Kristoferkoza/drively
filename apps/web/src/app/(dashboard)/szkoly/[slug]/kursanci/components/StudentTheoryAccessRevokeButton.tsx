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
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';

import { revokeStudentTheoryAccess } from '../lib/actions';

// Confirmed rather than immediate: the learner loses the theory the moment this
// runs, and the office cannot see from here what it is about to take away.
export const StudentTheoryAccessRevokeButton = ({
    schoolSlug,
    courseUuid,
}: {
    schoolSlug: string;
    courseUuid: string;
}) => {
    const router = useRouter();
    const [open, setOpen] = useState(false);
    const [pending, startTransition] = useTransition();

    const confirm = () => {
        startTransition(async () => {
            const result = await revokeStudentTheoryAccess(
                schoolSlug,
                courseUuid,
            );

            if (result.success) {
                toast.success(result.message ?? 'Dostęp cofnięty.', {
                    description: result.description,
                });
                setOpen(false);
                router.refresh();
                return;
            }

            toast.error(result.message ?? 'Nie udało się cofnąć dostępu.');
        });
    };

    return (
        <>
            <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setOpen(true)}
            >
                Cofnij dostęp do teorii
            </Button>

            <AlertDialog open={open} onOpenChange={setOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>
                            Cofnąć dostęp do teorii?
                        </AlertDialogTitle>
                        <AlertDialogDescription>
                            Kursant straci teorię otwartą przez tę szkołę.
                            Dostęp kupiony przez niego samego albo z promocji
                            zostaje nietknięty. Możesz otworzyć dostęp ponownie,
                            także na krótszy termin.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Anuluj</AlertDialogCancel>
                        <AlertDialogAction onClick={confirm} disabled={pending}>
                            Cofnij dostęp
                            {pending && <Spinner />}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    );
};
