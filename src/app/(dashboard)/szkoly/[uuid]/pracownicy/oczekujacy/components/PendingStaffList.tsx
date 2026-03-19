import { SectionHeader } from '@/components/SectionHeader';

import type { PendingStaffMember } from '../lib/schemas';
import { PendingRequestCard } from './PendingRequestCard';

export const PendingStaffList = ({
    pendingStaff,
}: {
    pendingStaff: PendingStaffMember[];
}) => {
    return (
        <div className="space-y-4">
            <SectionHeader label="Oczekujące prośby" />
            {pendingStaff.map((staff) => (
                <PendingRequestCard key={staff.uuid} request={staff} />
            ))}
        </div>
    );
};
