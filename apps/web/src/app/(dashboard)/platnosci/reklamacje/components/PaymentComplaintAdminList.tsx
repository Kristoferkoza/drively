import { Inbox } from 'lucide-react';

import { EmptyState } from '@/components/EmptyState';

import type { PaymentComplaint } from '@/lib/payments/schemas';

import { PaymentComplaintAdminCard } from './PaymentComplaintAdminCard';

interface PaymentComplaintAdminListProps {
    complaints: PaymentComplaint[];
}

export const PaymentComplaintAdminList = ({
    complaints,
}: PaymentComplaintAdminListProps) => {
    if (complaints.length === 0) {
        return (
            <EmptyState
                variant="card"
                icon={Inbox}
                title="Brak zgłoszeń"
                description="Brak zgłoszeń płatniczych dla wybranego filtra."
            />
        );
    }

    return (
        <div className="space-y-4">
            {complaints.map((complaint) => (
                <PaymentComplaintAdminCard
                    key={complaint.uuid}
                    complaint={complaint}
                />
            ))}
        </div>
    );
};
