'use client';

import { useTransition } from 'react';
import { useRouter } from 'next/navigation';

import { toast } from 'sonner';

import { ConfirmDialog } from '@/components/ConfirmDialog';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';

import type { FormState } from '@/types/form-state';

interface DeactivateEntityButtonProps {
    // The action and its arguments travel separately: the columns are built on
    // the server, and a reference crosses that boundary while a closure does not.
    action: (schoolSlug: string, entityUuid: string) => Promise<FormState>;
    schoolSlug: string;
    entityUuid: string;
    /** The button, and the question naming what deactivating does. */
    copy: { label: string; title: string; description: string };
    errorMessage: string;
    disabled?: boolean;
}

// A state change, not a deletion: past orders reference the record, so it stays
// in the database and the list refreshes rather than dropping a row.
export const DeactivateEntityButton = ({
    action,
    schoolSlug,
    entityUuid,
    copy,
    errorMessage,
    disabled = false,
}: DeactivateEntityButtonProps) => {
    const router = useRouter();
    const [pending, startTransition] = useTransition();

    return (
        <ConfirmDialog
            variant="destructive"
            trigger={
                <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={disabled || pending}
                >
                    {copy.label}
                    {pending && <Spinner />}
                </Button>
            }
            title={copy.title}
            description={copy.description}
            confirmLabel={copy.label}
            pending={pending}
            onConfirm={() => {
                startTransition(async () => {
                    const result = await action(schoolSlug, entityUuid);

                    if (result.success) {
                        // The action names the effect in its own message.
                        if (result.message) toast.success(result.message);
                        router.refresh();
                        return;
                    }

                    toast.error(result.message ?? errorMessage);
                });
            }}
        />
    );
};
