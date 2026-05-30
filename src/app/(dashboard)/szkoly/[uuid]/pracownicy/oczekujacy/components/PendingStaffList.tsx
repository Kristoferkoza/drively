'use client';

import { useTransition } from 'react';

import { toast } from 'sonner';

import { SectionHeader } from '@/components/SectionHeader';
import { Card } from '@/components/ui/card';

import {
    approvePendingStaffRequestAction,
    rejectPendingStaffRequestAction,
} from '../lib/actions';
import type { PendingStaffMember } from '../lib/schemas';
import { PendingRequestCard } from './PendingRequestCard';

interface PendingStaffListProps {
    schoolUuid: string;
    pendingStaff: PendingStaffMember[];
}

export const PendingStaffList = ({
    schoolUuid,
    pendingStaff,
}: PendingStaffListProps) => {
    const [pending, startTransition] = useTransition();

    const handleApprove = (request: PendingStaffMember) => {
        startTransition(async () => {
            const result = await approvePendingStaffRequestAction(
                schoolUuid,
                request.uuid,
            );

            if (result.success) {
                toast.success(
                    result.message ?? 'Pracownik został zatwierdzony.',
                );
            } else {
                toast.error(
                    result.message ?? 'Nie udało się zatwierdzić zgłoszenia.',
                );
            }
        });
    };

    const handleReject = (request: PendingStaffMember) => {
        startTransition(async () => {
            const result = await rejectPendingStaffRequestAction(
                schoolUuid,
                request.uuid,
            );

            if (result.success) {
                toast.success(
                    result.message ?? 'Zgłoszenie zostało odrzucone.',
                );
            } else {
                toast.error(
                    result.message ?? 'Nie udało się odrzucić zgłoszenia.',
                );
            }
        });
    };

    return (
        <div className="space-y-4">
            <SectionHeader label="Oczekujące prośby" />

            {pendingStaff.length === 0 ? (
                <Card className="space-y-1 p-5 text-center">
                    <h3 className="font-bold">Brak oczekujących zgłoszeń</h3>
                    <p className="text-muted-foreground text-sm">
                        W tej chwili żaden pracownik nie czeka na zatwierdzenie.
                    </p>
                </Card>
            ) : (
                pendingStaff.map((staff) => (
                    <PendingRequestCard
                        key={staff.uuid}
                        request={staff}
                        onApprove={handleApprove}
                        onReject={handleReject}
                        disabled={pending}
                    />
                ))
            )}
        </div>
    );
};
