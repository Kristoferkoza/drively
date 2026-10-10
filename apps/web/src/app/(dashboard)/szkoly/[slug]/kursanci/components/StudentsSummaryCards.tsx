import { MetricTile, MetricTileGrid } from '@/components/metrics';

import { getStudentSummaryTiles } from '../lib/student-summary-tiles';

interface StudentsSummaryCardsProps {
    totalCount: number;
    activeCount: number;
    withoutInstructorCount: number;
    unpaidCount: number;
    canAssignInstructors: boolean;
    canCheckPayments: boolean;
}

// Counted by the backend over the filter, not here from the page's own array:
// with the default limit of ten, a tile reading three meant three among ten rows
// out of ninety, and only one tile admitted it.
export const StudentsSummaryCards = ({
    canAssignInstructors,
    canCheckPayments,
    ...counts
}: StudentsSummaryCardsProps) => (
    <MetricTileGrid>
        {getStudentSummaryTiles(counts, {
            canAssignInstructors,
            canCheckPayments,
        }).map((tile) => (
            <MetricTile
                key={tile.label}
                variant="summary"
                label={tile.label}
                value={tile.value}
            />
        ))}
    </MetricTileGrid>
);
