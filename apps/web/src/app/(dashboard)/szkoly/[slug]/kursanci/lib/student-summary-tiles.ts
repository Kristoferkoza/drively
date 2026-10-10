interface StudentSummaryCounts {
    totalCount: number;
    activeCount: number;
    withoutInstructorCount: number;
    unpaidCount: number;
}

/** A tile shows only to the role that can act on it: assign an instructor, check a payment. */
export const getStudentSummaryTiles = (
    counts: StudentSummaryCounts,
    {
        canAssignInstructors,
        canCheckPayments,
    }: { canAssignInstructors: boolean; canCheckPayments: boolean },
) =>
    [
        { label: 'Kursanci łącznie', value: counts.totalCount, shown: true },
        { label: 'Aktywni', value: counts.activeCount, shown: true },
        {
            label: 'Bez instruktora',
            value: counts.withoutInstructorCount,
            shown: canAssignInstructors,
        },
        {
            label: 'Do sprawdzenia płatność',
            value: counts.unpaidCount,
            shown: canCheckPayments,
        },
    ]
        .filter((tile) => tile.shown)
        .map(({ label, value }) => ({ label, value }));
