import { Card, CardContent } from '@/components/ui/card';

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
            <Card>
                <CardContent className="text-muted-foreground p-6 text-sm">
                    Brak zgłoszeń płatniczych dla wybranego filtra.
                </CardContent>
            </Card>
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
