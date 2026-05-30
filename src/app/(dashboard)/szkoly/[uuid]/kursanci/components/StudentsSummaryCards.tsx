import { Card, CardContent } from '@/components/ui/card';

import type { SchoolStudent } from '../lib/schemas';

interface StudentsSummaryCardsProps {
    students: SchoolStudent[];
    totalCount: number;
}

export const StudentsSummaryCards = ({
    students,
    totalCount,
}: StudentsSummaryCardsProps) => {
    const visibleActive = students.filter(
        (student) => student.status === 'ACTIVE',
    ).length;
    const visibleUnassigned = students.filter(
        (student) => !student.instructor.assigned,
    ).length;
    const visibleMissingPayments = students.filter(
        (student) => student.payment.status !== 'SUCCEEDED',
    ).length;

    const cards = [
        { label: 'Kursanci łącznie', value: totalCount },
        { label: 'Aktywni na stronie', value: visibleActive },
        { label: 'Bez instruktora', value: visibleUnassigned },
        { label: 'Do sprawdzenia płatność', value: visibleMissingPayments },
    ];

    return (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {cards.map((card) => (
                <Card key={card.label} variant="summary">
                    <CardContent className="space-y-1 p-4">
                        <div className="text-muted-foreground text-sm">
                            {card.label}
                        </div>
                        <div className="text-2xl font-bold">{card.value}</div>
                    </CardContent>
                </Card>
            ))}
        </div>
    );
};
