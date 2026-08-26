import { createColumn } from '@/components/static-table';
import { DateTime } from '@/components/time/DateTime';

import type {
    AuthorityAnnualReport,
    AuthorityParticipantsReport,
} from './authority-report-schemas';

type ParticipantRow = AuthorityParticipantsReport['participants'][number];
type AnnualCategoryRow = AuthorityAnnualReport['categories'][number];

// Each report keeps the column order the regulation lists it in. The first
// identity column carries role 'title' so the below-md card gets a heading
// instead of an unnamed pile of fields.
export const participantColumns = [
    createColumn<ParticipantRow>({
        header: 'Uczestnik',
        cell: (participant) => participant.fullName,
        role: 'title',
    }),
    createColumn<ParticipantRow>({
        header: 'Kategoria',
        cell: (participant) => participant.category,
    }),
    createColumn<ParticipantRow>({
        header: 'Rozpoczęcie kursu',
        cell: (participant) =>
            participant.startedAt ? (
                <DateTime date={participant.startedAt} format="date" />
            ) : (
                '—'
            ),
    }),
];

export const annualCategoryColumns = [
    createColumn<AnnualCategoryRow>({
        header: 'Kategoria',
        cell: (row) => `kat. ${row.category}`,
        role: 'title',
    }),
    createColumn<AnnualCategoryRow>({
        header: 'Rozpoczęte',
        cell: (row) => row.startedCount,
    }),
    createColumn<AnnualCategoryRow>({
        header: 'Zakończone',
        cell: (row) => row.closedCount,
    }),
    createColumn<AnnualCategoryRow>({
        header: 'W tym ukończone',
        cell: (row) => row.completedCount,
    }),
    createColumn<AnnualCategoryRow>({
        header: 'W tym przerwane',
        cell: (row) => row.interruptedCount,
    }),
];
