'use client';

import { useId } from 'react';

import { Trash2 } from 'lucide-react';

import { ConfirmDialog } from '@/components/ConfirmDialog';
import { Button } from '@/components/ui/button';

interface DeleteReminderButtonProps {
    // Bound server action (deleteReminder.bind(null, uuid)); the confirmation
    // submits it so the delete keeps its revalidation.
    action: (formData: FormData) => void | Promise<void>;
}

// Deleting a reminder is permanent and stops its future notifications, so it
// asks first instead of firing on a single click (web-next: destructive actions
// name their effect and confirm).
export const DeleteReminderButton = ({ action }: DeleteReminderButtonProps) => {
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
                title="Usunąć przypomnienie?"
                description="Przypomnienie zostanie trwale usunięte i nie dostaniesz już o nim powiadomienia. Tej operacji nie można cofnąć."
                confirmLabel="Usuń przypomnienie"
                form={formId}
            />
        </form>
    );
};
