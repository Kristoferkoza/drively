import { Inbox, SearchX } from 'lucide-react';

import { EmptyState } from '@/components/EmptyState';

import type { PaymentComplaint } from '@/lib/payments/schemas';

import { PaymentComplaintAdminCard } from './PaymentComplaintAdminCard';

interface PaymentComplaintAdminListProps {
    complaints: PaymentComplaint[];
    /** True when the status filter is narrowing the queue. */
    hasActiveFilters: boolean;
}

export const PaymentComplaintAdminList = ({
    complaints,
    hasActiveFilters,
}: PaymentComplaintAdminListProps) => {
    if (complaints.length === 0) {
        return (
            <EmptyState
                variant="card"
                icon={hasActiveFilters ? SearchX : Inbox}
                title={
                    hasActiveFilters
                        ? 'Brak zgłoszeń w tym statusie'
                        : 'Brak zgłoszeń'
                }
                description={
                    hasActiveFilters
                        ? 'Żadne zgłoszenie nie ma wybranego statusu. Wybierz inny albo wróć do wszystkich.'
                        : 'Kolejka jest pusta. Zgłoszenia płatnicze pojawią się tutaj, gdy kursant zakwestionuje płatność.'
                }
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
