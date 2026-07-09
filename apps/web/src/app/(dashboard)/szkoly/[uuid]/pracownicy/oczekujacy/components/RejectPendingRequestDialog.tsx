'use client';

import { X } from 'lucide-react';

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

interface RejectPendingRequestDialogProps {
    request: PendingStaffMember;
    onReject?: (request: PendingStaffMember) => void;
    disabled?: boolean;
}

export const RejectPendingRequestDialog = ({
    request,
    onReject,
    disabled = false,
}: RejectPendingRequestDialogProps) => {
    return (
        <AlertDialog>
            <AlertDialogTrigger asChild>
                <Button
                    variant="destructive-outline"
                    size="sm"
                    type="button"
                    disabled={disabled}
                >
                    <X className="size-4 shrink-0" aria-hidden="true" />
                    Odrzuć
                </Button>
            </AlertDialogTrigger>

            <AlertDialogContent variant="destructive">
                <AlertDialogHeader>
                    <AlertDialogTitle>Odrzucić zgłoszenie?</AlertDialogTitle>

                    <AlertDialogDescription>
                        Czy na pewno chcesz odrzucić zgłoszenie użytkownika{' '}
                        <strong>{request.fullName}</strong>?
                    </AlertDialogDescription>
                </AlertDialogHeader>

                <AlertDialogFooter>
                    <AlertDialogCancel>Anuluj</AlertDialogCancel>
                    <AlertDialogAction onClick={() => onReject?.(request)}>
                        Odrzuć
                    </AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    );
};
