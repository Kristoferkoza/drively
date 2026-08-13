'use client';

import dynamic from 'next/dynamic';

import { Spinner } from '@/components/ui/spinner';

// Recharts is a large, client-only dependency and the chart sits below the fold,
// so load it on demand instead of shipping it in the finance route's initial JS.
export const FinancesChartLazy = dynamic(
    () => import('./FinancesChart').then((module) => module.FinancesChart),
    {
        ssr: false,
        loading: () => (
            <div className="mt-2 flex h-60 w-full items-center justify-center">
                <Spinner className="size-6" />
            </div>
        ),
    },
);
