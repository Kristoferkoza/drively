import Link from 'next/link';

import { Landmark } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import { schoolRoutes } from '@/lib/routes';

import type { FinanceSettlement } from '../lib/schemas';
import { SettlementAccountDetails } from './finance-settlement-card/SettlementAccountDetails';
import { SettlementMetricGrid } from './finance-settlement-card/SettlementMetricGrid';

interface FinanceSettlementCardProps {
    settlement: FinanceSettlement;
    schoolUuid: string;
}

export const FinanceSettlementCard = ({
    settlement,
    schoolUuid,
}: FinanceSettlementCardProps) => (
    <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <CardTitle>Rozliczenia szkoły</CardTitle>
            <Button
                asChild
                variant="outline"
                size="sm"
                className="w-full sm:w-fit"
            >
                <Link
                    href={schoolRoutes.financesTab.format({
                        schoolUuid,
                        tab: 'rozliczenia',
                    })}
                >
                    <Landmark className="size-4" aria-hidden="true" />
                    Szczegóły rozliczeń
                </Link>
            </Button>
        </CardHeader>
        <CardContent className="space-y-4">
            <SettlementMetricGrid settlement={settlement} />
            <SettlementAccountDetails settlement={settlement} />
        </CardContent>
    </Card>
);
