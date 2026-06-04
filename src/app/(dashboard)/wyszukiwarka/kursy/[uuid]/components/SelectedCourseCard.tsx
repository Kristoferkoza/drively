import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import type { LicenseCategoryCode } from '@/lib/category';
import { formatMoney } from '@/lib/formatters/money';

export const SelectedCourseCard = ({
    category,
    theoryHours,
    practiceHours,
    price,
}: {
    name: string;
    category: LicenseCategoryCode;
    theoryHours: number;
    practiceHours: number;
    price: number;
}) => (
    <Card>
        <CardHeader className="pb-0">
            <div className="flex items-center justify-between gap-3">
                <CardTitle>Wybrany kurs</CardTitle>
                <Badge variant="secondary">Kat. {category}</Badge>
            </div>
        </CardHeader>

        <CardContent className="pt-0">
            <div className="flex items-start justify-between gap-4">
                <p className="text-muted-foreground text-sm">
                    {theoryHours}h teorii + {practiceHours}h praktyki
                </p>
                <p className="text-xl font-bold">{formatMoney(price)}</p>
            </div>
        </CardContent>
    </Card>
);
