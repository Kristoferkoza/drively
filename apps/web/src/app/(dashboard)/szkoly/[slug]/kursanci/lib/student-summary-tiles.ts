import type { DataScope } from '@/lib/work-permissions';

interface StudentSummaryCounts {
    totalCount: number;
    activeCount: number;
    withoutInstructorCount: number;
    unpaidCount: number;
}

// The counts cover the viewer's whole reach whatever the list filters, so the first
// tile names that reach.
const TOTAL_LABELS: Record<DataScope, string> = {
    school: 'Kursanci w szkole',
    branches: 'Kursanci oddziałów',
    own: 'Twoi kursanci',
};

/** A tile shows only to the role that can act on it: assign an instructor, check a payment. */
export const getStudentSummaryTiles = (
    counts: StudentSummaryCounts,
    access: {
        canAssignInstructors: boolean;
        canCheckPayments: boolean;
        dataScope: DataScope;
    },
) =>
    [
        {
            label: TOTAL_LABELS[access.dataScope],
            value: counts.totalCount,
            shown: true,
        },
        { label: 'Aktywni', value: counts.activeCount, shown: true },
        {
            label: 'Bez instruktora',
            value: counts.withoutInstructorCount,
            shown: access.canAssignInstructors,
        },
        {
            label: 'Płatności do sprawdzenia',
            value: counts.unpaidCount,
            shown: access.canCheckPayments,
        },
    ]
        .filter((tile) => tile.shown)
        .map(({ label, value }) => ({ label, value }));
