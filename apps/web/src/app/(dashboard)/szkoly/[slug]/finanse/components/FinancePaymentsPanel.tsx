import Link from 'next/link';

import { Download } from 'lucide-react';

import { Button } from '@/components/ui/button';

import type { LicenseCategory } from '@/lib/category';

import type { FinancePayment } from '../lib/schemas';
import { FinancePaymentsSection } from './FinancePaymentsSection';

interface FinancePaymentsPanelProps {
    payments: FinancePayment[];
    paymentsTotalCount: number;
    categories: LicenseCategory[];
    exportHref: string;
}

export const FinancePaymentsPanel = ({
    payments,
    paymentsTotalCount,
    categories,
    exportHref,
}: FinancePaymentsPanelProps) => (
    <div className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="space-y-1">
                <h2 className="font-heading text-xl font-bold tracking-tight">
                    Płatności
                </h2>
                <p className="text-muted-foreground text-sm">
                    Filtruj wpłaty, zaległości i statusy płatności kursantów.
                </p>
            </div>
            <Button
                asChild
                variant="outline"
                size="sm"
                className="w-full sm:w-fit"
            >
                <Link href={exportHref}>
                    <Download className="size-4 shrink-0" aria-hidden="true" />
                    Eksport CSV
                </Link>
            </Button>
        </div>

        <FinancePaymentsSection
            payments={payments}
            paymentsTotalCount={paymentsTotalCount}
            categories={categories}
        />
    </div>
);
