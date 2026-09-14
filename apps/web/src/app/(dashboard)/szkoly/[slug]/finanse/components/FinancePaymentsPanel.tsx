import Link from 'next/link';

import { Download } from 'lucide-react';

import { Heading } from '@/components/Heading';
import { Button } from '@/components/ui/button';

import type { LicenseCategory } from '@/lib/category';

import type { FinancePayment } from '../lib/schemas';
import { FinancePaymentsSection } from './FinancePaymentsSection';

interface FinancePaymentsPanelProps {
    payments: FinancePayment[];
    paymentsTotalCount: number;
    categories: LicenseCategory[];
    exportHref: string;
    hasActiveFilters: boolean;
}

export const FinancePaymentsPanel = ({
    payments,
    paymentsTotalCount,
    categories,
    exportHref,
    hasActiveFilters,
}: FinancePaymentsPanelProps) => (
    <div className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="space-y-1">
                <Heading level={2}>Płatności</Heading>
                <p className="text-muted-foreground text-sm">
                    Filtruj wpłaty, zaległości i statusy płatności kursantów.
                </p>
            </div>
            <Button
                asChild
                variant="outline"
                size="sm"
                icon={Download}
                className="w-full sm:w-fit"
            >
                <Link href={exportHref}>Eksport CSV</Link>
            </Button>
        </div>

        <FinancePaymentsSection
            payments={payments}
            paymentsTotalCount={paymentsTotalCount}
            categories={categories}
            hasActiveFilters={hasActiveFilters}
        />
    </div>
);
