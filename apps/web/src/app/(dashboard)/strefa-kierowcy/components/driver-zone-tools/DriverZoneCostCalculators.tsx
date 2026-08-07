import { Calculator } from 'lucide-react';

import { BgIcon } from '@/components/BgIcon';
import { Card, CardContent, CardHeader } from '@/components/ui/card';

import { formatMoney } from '@/lib/formatters/money';

import { DriverZoneAmountInput } from './DriverZoneAmountInput';
import type { CostInput } from './data';

interface DriverZoneCostCalculatorsProps {
    courseCosts: CostInput[];
    retakeCosts: CostInput[];
    courseCostTotal: number;
    retakeCostTotal: number;
    onCourseCostChange: (id: string, value: number) => void;
    onRetakeCostChange: (id: string, value: number) => void;
}

const DriverZoneCostCalculators = ({
    courseCosts,
    retakeCosts,
    courseCostTotal,
    retakeCostTotal,
    onCourseCostChange,
    onRetakeCostChange,
}: DriverZoneCostCalculatorsProps) => (
    <section className="grid gap-4 xl:grid-cols-2">
        <Card>
            <CardHeader className="space-y-3">
                <BgIcon icon={Calculator} color="green" />
                <div className="space-y-1">
                    <h2 className="text-lg font-bold">
                        Kalkulator kosztów prawa jazdy
                    </h2>
                    <p className="text-muted-foreground text-sm">
                        Szybkie oszacowanie podstawowego budżetu przed kursem i
                        egzaminem.
                    </p>
                </div>
            </CardHeader>
            <CardContent className="space-y-4">
                <div className="grid gap-4 md:grid-cols-2">
                    {courseCosts.map((item) => (
                        <DriverZoneAmountInput
                            key={item.id}
                            item={item}
                            inputId={`driver-zone-course-cost-${item.id}`}
                            onChange={onCourseCostChange}
                        />
                    ))}
                </div>
                <div className="bg-muted/50 rounded-md p-4">
                    <p className="text-muted-foreground text-sm">
                        Szacowany koszt startowy
                    </p>
                    <p className="text-3xl font-bold">
                        {formatMoney(courseCostTotal)}
                    </p>
                </div>
            </CardContent>
        </Card>

        <Card>
            <CardHeader className="space-y-3">
                <BgIcon icon={Calculator} color="yellow" />
                <div className="space-y-1">
                    <h2 className="text-lg font-bold">
                        Kalkulator kosztów poprawki
                    </h2>
                    <p className="text-muted-foreground text-sm">
                        Pomaga zobaczyć, ile może kosztować ponowny termin razem
                        z jazdami dodatkowymi.
                    </p>
                </div>
            </CardHeader>
            <CardContent className="space-y-4">
                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-1 2xl:grid-cols-2">
                    {retakeCosts.map((item) => (
                        <DriverZoneAmountInput
                            key={item.id}
                            item={item}
                            inputId={`driver-zone-retake-cost-${item.id}`}
                            onChange={onRetakeCostChange}
                        />
                    ))}
                </div>
                <div className="bg-muted/50 rounded-md p-4">
                    <p className="text-muted-foreground text-sm">
                        Szacowany koszt kolejnego podejścia
                    </p>
                    <p className="text-3xl font-bold">
                        {formatMoney(retakeCostTotal)}
                    </p>
                </div>
            </CardContent>
        </Card>
    </section>
);

export { DriverZoneCostCalculators };
