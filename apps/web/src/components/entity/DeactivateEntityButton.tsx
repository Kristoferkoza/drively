'use client';

import { useTransition } from 'react';
import { useRouter } from 'next/navigation';

import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';

import type { FormState } from '@/types/form-state';

interface DeactivateEntityButtonProps {
    // The action and its arguments travel separately: the columns are built on
    // the server, and a reference crosses that boundary while a closure does not.
    action: (schoolSlug: string, entityUuid: string) => Promise<FormState>;
    schoolSlug: string;
    entityUuid: string;
    /** Shown when the backend answers without a message of its own. */
    successMessage: string;
    errorMessage: string;
    disabled?: boolean;
}

// A state change, not a deletion: past orders reference the record, so it stays
// in the database and the list refreshes rather than dropping a row.
export const DeactivateEntityButton = ({
    action,
    schoolSlug,
    entityUuid,
    successMessage,
    errorMessage,
    disabled = false,
}: DeactivateEntityButtonProps) => {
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
                    const result = await action(schoolSlug, entityUuid);

                    if (result.success) {
                        toast.success(result.message ?? successMessage);
                        router.refresh();
                        return;
                    }

                    toast.error(result.message ?? errorMessage);
                });
            }}
        >
            Dezaktywuj
            {pending && <Spinner />}
        </Button>
    );
};
