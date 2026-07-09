import type { PaymentOperationsSection } from '@/lib/payments/schemas';

import { PaymentOperationsSectionCard } from './PaymentOperationsSectionCard';

interface PaymentOperationsSectionsGridProps {
    sections: PaymentOperationsSection[];
}

export const PaymentOperationsSectionsGrid = ({
    sections,
}: PaymentOperationsSectionsGridProps) => (
    <div className="grid gap-4 lg:grid-cols-2">
        {sections.map((section) => (
            <PaymentOperationsSectionCard
                key={section.code}
                section={section}
            />
        ))}
    </div>
);
