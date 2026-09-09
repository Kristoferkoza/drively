import Link from 'next/link';

import { Landmark } from 'lucide-react';

import { ForbiddenState } from '@/components/ForbiddenState';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import { schoolRoutes } from '@/lib/routes';

import type { FinanceSettlement } from '../lib/schemas';
import { SettlementAccountDetails } from './finance-settlement-card/SettlementAccountDetails';
import { SettlementMetricGrid } from './finance-settlement-card/SettlementMetricGrid';

interface FinanceSettlementCardProps {
    settlement: FinanceSettlement | null;
    schoolSlug: string;
}

export const FinanceSettlementCard = ({
    settlement,
    schoolSlug,
}: FinanceSettlementCardProps) => (
    <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <CardTitle>Rozliczenia szkoły</CardTitle>
            {settlement && (
                <Button
                    asChild
                    variant="outline"
                    size="sm"
                    icon={Landmark}
                    className="w-full sm:w-fit"
                >
                    <Link
                        href={schoolRoutes.financesTab.format({
                            schoolSlug,
                            tab: 'rozliczenia',
                        })}
                    >
                        Szczegóły rozliczeń
                    </Link>
                </Button>
            )}
        </CardHeader>
        <CardContent className="space-y-4">
            {settlement ? (
                <>
                    <SettlementMetricGrid settlement={settlement} />
                    <SettlementAccountDetails settlement={settlement} />
                </>
            ) : (
                // Not an empty state: the payouts exist, this reach does not
                // cover them, and the payments above are narrowed to it.
                <ForbiddenState
                    variant="inline"
                    titleAs="h3"
                    title="Wypłaty są poza Twoim zakresem danych"
                    description="Konto rozliczeniowe u operatora płatności zna szkołę, a nie jej oddziały, więc te kwoty wymagają zakresu całej szkoły. Płatności swojego zakresu masz na liście poniżej."
                />
            )}
        </CardContent>
    </Card>
);
