'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';

import { toast } from 'sonner';

import { ConfirmDialog } from '@/components/ConfirmDialog';
import { Button } from '@/components/ui/button';

import { revokeStudentTheoryAccess } from '../lib/actions/theory-access';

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
        // The trigger is what Radix returns focus to when the dialog closes.
        <ConfirmDialog
            variant="destructive"
            open={open}
            onOpenChange={setOpen}
            trigger={
                <Button type="button" variant="outline" size="sm">
                    Cofnij dostęp do teorii
                </Button>
            }
            title="Cofnąć dostęp do teorii?"
            description="Kursant straci teorię otwartą przez tę szkołę. Dostęp kupiony przez niego samego albo z promocji zostaje nietknięty. Możesz otworzyć dostęp ponownie, także na krótszy termin."
            confirmLabel="Cofnij dostęp"
            onConfirm={confirm}
            pending={pending}
        />
    );
};
