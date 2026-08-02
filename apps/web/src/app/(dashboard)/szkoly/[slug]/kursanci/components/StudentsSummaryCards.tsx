import { MetricTile, MetricTileGrid } from '@/components/metrics';

interface StudentsSummaryCardsProps {
    totalCount: number;
    activeCount: number;
    withoutInstructorCount: number;
    unpaidCount: number;
}

/**
 * The roster tiles, counted by the backend over the filter (L26-HYG-16).
 *
 * They used to be counted here from the page's own `students` array: with the
 * default limit of ten, "Bez instruktora: 3" meant three among the ten rows on
 * screen, out of ninety. Only one tile admitted it, by saying "na stronie" in
 * its label, which made the other three read as school-wide facts.
 */
export const StudentsSummaryCards = ({
    totalCount,
    activeCount,
    withoutInstructorCount,
    unpaidCount,
}: StudentsSummaryCardsProps) => {
    const cards = [
        { label: 'Kursanci łącznie', value: totalCount },
        { label: 'Aktywni', value: activeCount },
        { label: 'Bez instruktora', value: withoutInstructorCount },
        { label: 'Do sprawdzenia płatność', value: unpaidCount },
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
