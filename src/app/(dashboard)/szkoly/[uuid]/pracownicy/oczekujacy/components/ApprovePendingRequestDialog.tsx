'use client';

import { Check } from 'lucide-react';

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

import type { PendingStaffMember } from '../lib/schemas';

interface ApprovePendingRequestDialogProps {
    request: PendingStaffMember;
    onApprove?: (request: PendingStaffMember) => void;
    disabled?: boolean;
}

export const ApprovePendingRequestDialog = ({
    request,
    onApprove,
    disabled = false,
}: ApprovePendingRequestDialogProps) => {
    return (
        <AlertDialog>
            <AlertDialogTrigger asChild>
                <Button size="sm" type="button" disabled={disabled}>
                    <Check className="size-4 shrink-0" aria-hidden="true" />
                    Zatwierdź
                </Button>
            </AlertDialogTrigger>

            <AlertDialogContent>
                <AlertDialogHeader>
                    <AlertDialogTitle>Zatwierdzić zgłoszenie?</AlertDialogTitle>

                    <AlertDialogDescription>
                        Czy na pewno chcesz zatwierdzić zgłoszenie użytkownika{' '}
                        <strong>{request.fullName}</strong>?
                    </AlertDialogDescription>
                </AlertDialogHeader>

                <AlertDialogFooter>
                    <AlertDialogCancel>Anuluj</AlertDialogCancel>
                    <AlertDialogAction onClick={() => onApprove?.(request)}>
                        Zatwierdź
                    </AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    );
};
