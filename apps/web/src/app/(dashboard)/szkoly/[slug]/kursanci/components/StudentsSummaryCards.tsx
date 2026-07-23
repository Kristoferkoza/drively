import { MetricTile, MetricTileGrid } from '@/components/metrics';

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
        <MetricTileGrid>
            {cards.map((card) => (
                <MetricTile
                    key={card.label}
                    variant="summary"
                    label={card.label}
                    value={card.value}
                />
            ))}
        </MetricTileGrid>
    );
};
