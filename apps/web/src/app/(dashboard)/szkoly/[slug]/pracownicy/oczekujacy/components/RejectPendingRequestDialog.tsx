'use client';

import { X } from 'lucide-react';

import { ConfirmDialog } from '@/components/ConfirmDialog';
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
        <ConfirmDialog
            trigger={
                <Button
                    variant="destructive-outline"
                    size="sm"
                    type="button"
                    icon={X}
                    disabled={disabled}
                >
                    Odrzuć
                </Button>
            }
            variant="destructive"
            title="Odrzucić zgłoszenie?"
            description={
                <>
                    Czy na pewno chcesz odrzucić zgłoszenie użytkownika{' '}
                    <strong>{request.fullName}</strong>?
                </>
            }
            confirmLabel="Odrzuć"
            onConfirm={() => onReject?.(request)}
        />
    );
};
