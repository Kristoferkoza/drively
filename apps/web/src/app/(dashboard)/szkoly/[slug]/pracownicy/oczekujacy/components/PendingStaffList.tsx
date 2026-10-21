'use client';

import { useTransition } from 'react';

import { toast } from 'sonner';

import { EmptyState } from '@/components/EmptyState';
import { SectionHeader } from '@/components/SectionHeader';

import type { WorkPermissionPresetKey } from '@/lib/work-permissions';

import {
    approvePendingStaffRequestAction,
    rejectPendingStaffRequestAction,
} from '../lib/actions';
import type { PendingStaffMember } from '../lib/schemas';
import { PendingRequestCard } from './PendingRequestCard';

interface PendingStaffListProps {
    schoolSlug: string;
    pendingStaff: PendingStaffMember[];
}

export const PendingStaffList = ({
    schoolSlug,
    pendingStaff,
}: PendingStaffListProps) => {
    const [pending, startTransition] = useTransition();

    const handleApprove = (
        request: PendingStaffMember,
        preset: WorkPermissionPresetKey,
    ) => {
        startTransition(async () => {
            const result = await approvePendingStaffRequestAction(
                schoolSlug,
                request.uuid,
                preset,
            );

            if (result.success) {
                toast.success(
                    result.message ?? 'Pracownik został zatwierdzony.',
                );
            } else {
                toast.error(
                    result.message ??
                        'Nie udało się zatwierdzić zgłoszenia. Spróbuj ponownie za chwilę.',
                );
            }
        });
    };

    const handleReject = (request: PendingStaffMember) => {
        startTransition(async () => {
            const result = await rejectPendingStaffRequestAction(
                schoolSlug,
                request.uuid,
            );

            if (result.success) {
                toast.success(
                    result.message ?? 'Zgłoszenie zostało odrzucone.',
                );
            } else {
                toast.error(
                    result.message ??
                        'Nie udało się odrzucić zgłoszenia. Spróbuj ponownie za chwilę.',
                );
            }
        });
    };

    return (
        <div className="space-y-4">
            <SectionHeader label="Oczekujące zgłoszenia" />

            {pendingStaff.length === 0 ? (
                <EmptyState
                    title="Brak oczekujących zgłoszeń"
                    description="Zgłoszenie pojawi się tutaj, gdy ktoś wyśle je z kodem dołączenia szkoły."
                    variant="compact"
                />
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
