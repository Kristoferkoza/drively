'use client';

import { Trash2 } from 'lucide-react';

import {
    AlertDialog,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';

import { PendingActionButton } from '../../../components/PendingActionButton';

interface DeleteReminderButtonProps {
    // Bound server action (deleteReminder.bind(null, uuid)); the confirm form
    // submits it so the delete keeps its revalidation and pending behaviour.
    action: (formData: FormData) => void | Promise<void>;
}

// Deleting a reminder is permanent and stops its future notifications, so it
// asks first instead of firing on a single click (web-next: destructive actions
// name their effect and confirm).
export const DeleteReminderButton = ({ action }: DeleteReminderButtonProps) => (
    <AlertDialog>
        <AlertDialogTrigger asChild>
            <Button
                type="button"
                variant="ghost"
                icon={Trash2}
                className="w-full sm:w-auto"
            >
                Usuń
            </Button>
        </AlertDialogTrigger>
        <AlertDialogContent>
            <AlertDialogHeader>
                <AlertDialogTitle>Usunąć przypomnienie?</AlertDialogTitle>
                <AlertDialogDescription>
                    Przypomnienie zostanie trwale usunięte i nie dostaniesz już
                    o nim powiadomienia. Tej operacji nie można cofnąć.
                </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
                <AlertDialogCancel>Anuluj</AlertDialogCancel>
                <form action={action}>
                    <PendingActionButton variant="destructive">
                        Usuń przypomnienie
                    </PendingActionButton>
                </form>
            </AlertDialogFooter>
        </AlertDialogContent>
    </AlertDialog>
);
