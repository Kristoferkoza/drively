import { createColumn } from '@/components/static-table';
import { DateTime } from '@/components/time/DateTime';

import { formatDaysPl } from '@/utils/pluralizePl';

import type {
    AuthorityAnnualReport,
    AuthorityCompletedParticipantsReport,
    AuthorityInternalExamReport,
    AuthorityParticipantsReport,
} from './authority-report-schemas';

type ParticipantRow = AuthorityParticipantsReport['participants'][number];
type ExamRow = AuthorityInternalExamReport['exams'][number];
type CompletedParticipantRow =
    AuthorityCompletedParticipantsReport['participants'][number];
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

export const internalExamColumns = [
    createColumn<ExamRow>({
        header: 'Kursant',
        cell: (exam) => exam.fullName,
        role: 'title',
    }),
    createColumn<ExamRow>({
        header: 'Kategoria',
        cell: (exam) => exam.category,
    }),
    createColumn<ExamRow>({
        header: 'Termin',
        cell: (exam) =>
            exam.scheduledAt ? (
                <DateTime date={exam.scheduledAt} format="datetime" />
            ) : (
                'nieustalony'
            ),
    }),
];

export const completedParticipantColumns = [
    createColumn<CompletedParticipantRow>({
        header: 'Uczestnik',
        cell: (participant) => participant.fullName,
        role: 'title',
    }),
    createColumn<CompletedParticipantRow>({
        header: 'Kategoria',
        cell: (participant) => participant.category,
    }),
    createColumn<CompletedParticipantRow>({
        header: 'Zakończenie',
        cell: (participant) => (
            <>
                <DateTime date={participant.closedAt} format="date" />
                <span className="text-muted-foreground block text-xs">
                    {participant.closureReasonLabel}
                </span>
            </>
        ),
    }),
    createColumn<CompletedParticipantRow>({
        header: 'Termin zgłoszenia',
        cell: (participant) => (
            <>
                <DateTime date={participant.reportingDeadline} format="date" />
                <span
                    className={
                        participant.isOverdue
                            ? 'text-danger-text block text-xs font-bold'
                            : 'text-muted-foreground block text-xs'
                    }
                >
                    {participant.isOverdue
                        ? 'po terminie'
                        : participant.daysLeft === 0
                          ? 'termin mija dziś'
                          : `pozostało ${formatDaysPl(participant.daysLeft)}`}
                </span>
            </>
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
