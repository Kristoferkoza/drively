'use client'

import { SectionHeader } from '@/components/SectionHeader';

import type { PendingStaffMember } from '../lib/schemas';
import { PendingRequestCard } from './PendingRequestCard';
import { toast } from 'sonner';

export const PendingStaffList = ({
    pendingStaff,
}: {
    pendingStaff: PendingStaffMember[];
}) => {
    const handleApprove = () => {
        toast.success('Pracownik zatwierdzony')
    }

    const handleReject = () => {
        toast.success('Pracownik odrzucony')
    }

    return (
        <div className="space-y-4">
            <SectionHeader label="Oczekujące prośby" />
            {pendingStaff.map((staff) => (
                <PendingRequestCard
                    key={staff.uuid}
                    request={staff}
                    onApprove={handleApprove}
                    onReject={handleReject}
                />
            ))}
        </div>
    );
};
