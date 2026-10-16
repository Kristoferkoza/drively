import Link from 'next/link';

import { Button } from '@/components/ui/button';

import {
    buildComplaintStatusFilterHref,
    complaintStatusFilters,
    type ComplaintStatusFilter,
} from './complaint-admin-helpers';

interface PaymentComplaintStatusFiltersProps {
    status?: ComplaintStatusFilter;
}

export const PaymentComplaintStatusFilters = ({
    status,
}: PaymentComplaintStatusFiltersProps) => (
    <div className="flex flex-wrap gap-2">
        {complaintStatusFilters.map((filter) => (
            <Button
                key={filter.value || 'all'}
                asChild
                size="sm"
                variant={
                    filter.value === (status ?? '') ? 'default' : 'outline'
                }
            >
                <Link href={buildComplaintStatusFilterHref(filter.value)}>
                    {filter.label}
                </Link>
            </Button>
        ))}
    </div>
);
