'use client';

import { useId } from 'react';

import { Trash2 } from 'lucide-react';

import { ConfirmDialog } from '@/components/ConfirmDialog';
import { Button } from '@/components/ui/button';

interface ConfirmDeleteButtonProps {
    // Bound server action (deleteX.bind(null, uuid)); the confirmation submits it so
    // the delete keeps its revalidation.
    action: (formData: FormData) => void | Promise<void>;
    title: string;
    description: string;
    confirmLabel: string;
}

// A permanent delete asks first instead of firing on a single click.
export const ConfirmDeleteButton = ({
    action,
    title,
    description,
    confirmLabel,
}: ConfirmDeleteButtonProps) => {
    const formId = useId();

    return (
        <form id={formId} action={action} className="contents">
            <ConfirmDialog
                trigger={
                    <Button
                        type="button"
                        variant="ghost"
                        icon={Trash2}
                        className="w-full sm:w-auto"
                    >
                        Usuń
                    </Button>
                }
                variant="destructive"
                title={title}
                description={description}
                confirmLabel={confirmLabel}
                form={formId}
            />
        </form>
    );
};
