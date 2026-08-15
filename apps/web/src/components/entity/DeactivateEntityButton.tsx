'use client';

import { useTransition } from 'react';
import { useRouter } from 'next/navigation';

import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';

import type { FormState } from '@/types/formState';

interface DeactivateEntityButtonProps {
    /**
     * The server action and its two arguments travel separately because the
     * columns are built on the server: a reference to an action crosses that
     * boundary, a closure around it does not.
     */
    action: (schoolSlug: string, entityUuid: string) => Promise<FormState>;
    schoolSlug: string;
    entityUuid: string;
    /** Shown when the backend answers without a message of its own. */
    successMessage: string;
    errorMessage: string;
    disabled?: boolean;
}

/**
 * Takes a catalogue record out of use. The record stays in the database because
 * it is referenced by past orders, so this is a state change rather than a
 * deletion, and the list is refreshed instead of edited in place.
 */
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
