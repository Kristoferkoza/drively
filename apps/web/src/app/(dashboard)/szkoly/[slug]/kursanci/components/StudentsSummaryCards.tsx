import { MetricTile, MetricTileGrid } from '@/components/metrics';

import type { DataScope } from '@/lib/work-permissions';

import { getStudentSummaryTiles } from '../lib/student-summary-tiles';

interface StudentsSummaryCardsProps {
    totalCount: number;
    activeCount: number;
    withoutInstructorCount: number;
    unpaidCount: number;
    canAssignInstructors: boolean;
    canCheckPayments: boolean;
    dataScope: DataScope;
}

// Counted by the backend over the viewer's whole reach, neither the filter nor the
// page: with the default limit of ten, a tile reading three meant three of ten rows.
export const StudentsSummaryCards = ({
    canAssignInstructors,
    canCheckPayments,
    dataScope,
    ...counts
}: StudentsSummaryCardsProps) => (
    <MetricTileGrid>
        {getStudentSummaryTiles(counts, {
            canAssignInstructors,
            canCheckPayments,
            dataScope,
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
