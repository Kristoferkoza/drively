'use client';

import { useActionState, useId, useState } from 'react';
import { useRouter } from 'next/navigation';

import { Users } from 'lucide-react';

import { EmptyState } from '@/components/EmptyState';
import { Heading } from '@/components/Heading';
import { filterSearchableOptions } from '@/components/select/searchable-select';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

import { useFormStateToast } from '@/hooks/use-form-state-toast';
import { useUnsavedChangesGuard } from '@/hooks/use-unsaved-changes-guard';
import { cn } from '@/lib/cn';
import type { FormState } from '@/types/form-state';
import { safeGet } from '@/utils/safe-get';

import { saveTheoryAttendance } from '../lib/actions';
import {
    UNMARKED,
    countMarked,
    markVisible,
    savesNothing,
} from '../lib/attendance-sheet';
import type { TheorySessionDetail } from '../lib/schemas';
import { THEORY_ATTENDANCE_STATUS_LABELS } from '../lib/schemas';
import { TheoryAttendanceSaveBar } from './TheoryAttendanceSaveBar';

const INITIAL_STATE: FormState = { success: false };

const STATUS_OPTIONS = ['PRESENT', 'ABSENT', 'EXCUSED', 'UNMARKED'] as const;

// "No entry yet", not an answer: the sheet sends nothing for it.
const STATUS_LABELS: Record<string, string> = {
    ...THEORY_ATTENDANCE_STATUS_LABELS,
    UNMARKED: 'Bez wpisu',
};

type AttendanceState = Record<string, string>;

const buildInitialState = (detail: TheorySessionDetail): AttendanceState => {
    const marked = new Map(
        detail.attendance.map((entry) => [entry.enrollmentUuid, entry.status]),
    );
    return Object.fromEntries(
        detail.candidates.map((candidate) => [
            candidate.enrollmentUuid,
            marked.get(candidate.enrollmentUuid) ?? UNMARKED,
        ]),
    );
};

const NOTE_ELIGIBLE_STATUSES = new Set(['ABSENT', 'EXCUSED']);

const buildInitialNotes = (detail: TheorySessionDetail): AttendanceState => {
    const marked = new Map(
        detail.attendance.map((entry) => [entry.enrollmentUuid, entry.note]),
    );
    return Object.fromEntries(
        detail.candidates.map((candidate) => [
            candidate.enrollmentUuid,
            marked.get(candidate.enrollmentUuid) ?? '',
        ]),
    );
};

/** A radio per student, not a checkbox: absent and not-marked-yet are different answers. */
export const TheoryAttendanceSheet = ({
    detail,
    schoolSlug,
}: {
    detail: TheorySessionDetail;
    schoolSlug: string;
}) => {
    const router = useRouter();
    const [statuses, setStatuses] = useState<AttendanceState>(() =>
        buildInitialState(detail),
    );
    const [notes, setNotes] = useState<AttendanceState>(() =>
        buildInitialNotes(detail),
    );
    const [query, setQuery] = useState('');
    const [savedNothing, setSavedNothing] = useState(false);
    const searchId = useId();
    const [state, formAction, pending] = useActionState(
        saveTheoryAttendance,
        INITIAL_STATE,
    );

    // Refreshed on failure too: the sheet is refused when it names someone the
    // candidate list no longer holds, and without this a manual reload would be
    // the only way out, throwing away every mark made so far.
    useFormStateToast(state, {
        onSuccess: () => router.refresh(),
        onError: () => router.refresh(),
    });
    // Measured against the server's sheet, so the refresh after a save clears it.
    const dirty =
        JSON.stringify(statuses) !==
            JSON.stringify(buildInitialState(detail)) ||
        JSON.stringify(notes) !== JSON.stringify(buildInitialNotes(detail));
    const { discardDialog } = useUnsavedChangesGuard(dirty);

    // Attendance stays on the record after a course closes, but a closed course
    // is no longer a candidate. Showing those entries read-only keeps the sheet
    // honest about who was in the room; the backend refuses to delete them.
    const candidateUuids = new Set(
        detail.candidates.map((candidate) => candidate.enrollmentUuid),
    );
    const archivedEntries = detail.attendance.filter(
        (entry) => !candidateUuids.has(entry.enrollmentUuid),
    );

    if (detail.candidates.length === 0 && archivedEntries.length === 0) {
        return (
            <EmptyState
                icon={Users}
                title="Brak aktywnych kursantów"
                description="Lista obecności pojawi się, gdy szkoła będzie miała aktywnych kursantów."
            />
        );
    }

    // The same matching every select in the panel uses, so one surname behaves
    // the same here as in the scheduling window.
    const visibleUuids = new Set(
        filterSearchableOptions(
            detail.candidates.map((candidate) => ({
                value: candidate.enrollmentUuid,
                label: candidate.fullName,
            })),
            query,
        ).map((option) => option.value),
    );
    const searching = query.trim().length > 0;
    const markVisibleRows = (status: string) =>
        setStatuses((current) => markVisible(current, visibleUuids, status));
    const markedCount = countMarked(statuses);
    const savedEntryCount = detail.attendance.filter((entry) =>
        candidateUuids.has(entry.enrollmentUuid),
    ).length;

    return (
        <>
            {discardDialog}
            <form
                action={formAction}
                method="post"
                onSubmit={(event) => {
                    if (!savesNothing(statuses, savedEntryCount)) return;
                    event.preventDefault();
                    setSavedNothing(true);
                }}
                className="space-y-4"
            >
                <input type="hidden" name="schoolSlug" value={schoolSlug} />
                <input
                    type="hidden"
                    name="sessionUuid"
                    value={detail.session.uuid}
                />

                {detail.canManage && (
                    <div className="flex flex-wrap gap-2">
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => markVisibleRows('PRESENT')}
                        >
                            {searching
                                ? 'Zaznacz widocznych jako obecnych'
                                : 'Zaznacz wszystkich obecnych'}
                        </Button>
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => markVisibleRows(UNMARKED)}
                        >
                            {searching ? 'Wyczyść widocznych' : 'Wyczyść listę'}
                        </Button>
                    </div>
                )}

                <div className="max-w-sm">
                    <Label htmlFor={searchId}>Szukaj kursanta</Label>
                    <Input
                        id={searchId}
                        type="search"
                        value={query}
                        onChange={(event) => setQuery(event.target.value)}
                        placeholder="Nazwisko kursanta"
                    />
                </div>

                {visibleUuids.size === 0 && (
                    <p className="text-muted-foreground text-sm">
                        Nikt na liście nie pasuje do tego wyszukiwania.
                    </p>
                )}

                <ul className="space-y-2">
                    {detail.candidates.map((candidate) => {
                        const status =
                            statuses[candidate.enrollmentUuid] ?? UNMARKED;
                        // Kept in state so the text survives toggling, but shown and submitted
                        // only while a reason applies: a student back to present has no old note.
                        const takesNote = NOTE_ELIGIBLE_STATUSES.has(status);
                        return (
                            <li
                                key={candidate.enrollmentUuid}
                                // Hidden, never unmounted: every row carries its own
                                // status and note as hidden inputs, and a row taken out
                                // of the DOM would take its mark out of the submission.
                                className={cn(
                                    'bg-card rounded-lg border p-3',
                                    !visibleUuids.has(
                                        candidate.enrollmentUuid,
                                    ) && 'hidden',
                                )}
                            >
                                <input
                                    type="hidden"
                                    name="enrollmentUuid"
                                    value={candidate.enrollmentUuid}
                                />
                                <input
                                    type="hidden"
                                    name={`status:${candidate.enrollmentUuid}`}
                                    value={status}
                                />
                                <input
                                    type="hidden"
                                    name={`note:${candidate.enrollmentUuid}`}
                                    value={
                                        takesNote
                                            ? (notes[
                                                  candidate.enrollmentUuid
                                              ] ?? '')
                                            : ''
                                    }
                                />
                                <fieldset className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                                    <legend className="sr-only">
                                        Obecność: {candidate.fullName}
                                    </legend>
                                    <div className="min-w-0">
                                        <p className="truncate text-sm font-bold">
                                            {candidate.fullName}
                                        </p>
                                        <p className="text-muted-foreground text-xs">
                                            Kategoria {candidate.category}
                                        </p>
                                    </div>
                                    <div
                                        className="flex flex-wrap gap-1"
                                        role="radiogroup"
                                        aria-label={`Obecność: ${candidate.fullName}`}
                                    >
                                        {STATUS_OPTIONS.map((option) => {
                                            const active = status === option;
                                            return (
                                                <Button
                                                    key={option}
                                                    type="button"
                                                    size="sm"
                                                    // A row nobody touched stays neutral: only
                                                    // a chosen answer is filled.
                                                    variant={
                                                        active &&
                                                        option !== UNMARKED
                                                            ? 'default'
                                                            : 'outline'
                                                    }
                                                    className={cn(
                                                        active &&
                                                            option ===
                                                                UNMARKED &&
                                                            'text-muted-foreground border-dashed',
                                                    )}
                                                    role="radio"
                                                    aria-checked={active}
                                                    disabled={!detail.canManage}
                                                    onClick={() =>
                                                        setStatuses(
                                                            (current) => ({
                                                                ...current,
                                                                [candidate.enrollmentUuid]:
                                                                    option,
                                                            }),
                                                        )
                                                    }
                                                >
                                                    {safeGet(
                                                        STATUS_LABELS,
                                                        option,
                                                    ) ?? option}
                                                </Button>
                                            );
                                        })}
                                    </div>
                                </fieldset>
                                {takesNote && (
                                    <div className="mt-2 space-y-1">
                                        <Label
                                            htmlFor={`note-${candidate.enrollmentUuid}`}
                                            className="text-xs"
                                        >
                                            Powód (opcjonalnie)
                                        </Label>
                                        <Input
                                            id={`note-${candidate.enrollmentUuid}`}
                                            value={
                                                notes[
                                                    candidate.enrollmentUuid
                                                ] ?? ''
                                            }
                                            onChange={(event) =>
                                                setNotes((current) => ({
                                                    ...current,
                                                    [candidate.enrollmentUuid]:
                                                        event.target.value,
                                                }))
                                            }
                                            placeholder="Krótki opis, bez podawania danych wrażliwych"
                                            disabled={!detail.canManage}
                                        />
                                    </div>
                                )}
                            </li>
                        );
                    })}
                </ul>

                {archivedEntries.length > 0 && (
                    <section className="space-y-2">
                        <Heading level={3} size="label">
                            Kursanci spoza aktywnej listy
                        </Heading>
                        <p className="text-muted-foreground text-xs">
                            Ich kurs został zamknięty po tych zajęciach. Wpis
                            zostaje w ewidencji i nie zmienia się przy zapisie
                            listy.
                        </p>
                        <ul className="space-y-2">
                            {archivedEntries.map((entry) => (
                                <li
                                    key={entry.enrollmentUuid}
                                    className="text-muted-foreground flex flex-wrap items-center justify-between gap-2 rounded-md border border-dashed p-3 text-sm"
                                >
                                    <span className="truncate">
                                        {entry.fullName}
                                    </span>
                                    <span className="text-xs">
                                        {safeGet(STATUS_LABELS, entry.status) ??
                                            entry.status}
                                    </span>
                                </li>
                            ))}
                        </ul>
                    </section>
                )}

                {detail.canManage ? (
                    <TheoryAttendanceSaveBar
                        markedCount={markedCount}
                        total={detail.candidates.length}
                        savedNothing={savedNothing}
                        pending={pending}
                    />
                ) : (
                    <p className="text-muted-foreground text-xs">
                        Obecność zapisuje biuro albo instruktor prowadzący te
                        zajęcia.
                    </p>
                )}
            </form>
        </>
    );
};
