'use client';

import { useActionState, useState } from 'react';
import { useRouter } from 'next/navigation';

import { Users } from 'lucide-react';

import { EmptyState } from '@/components/EmptyState';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';

import { useFormStateToast } from '@/hooks/useFormStateToast';
import type { FormState } from '@/types/formState';
import { safeGet } from '@/utils/safeGet';

import { saveTheoryAttendance } from '../lib/actions';
import type { TheorySessionDetail } from '../lib/schemas';
import { THEORY_ATTENDANCE_STATUS_LABELS } from '../lib/schemas';

const INITIAL_STATE: FormState = { success: false };

const STATUS_OPTIONS = ['PRESENT', 'ABSENT', 'EXCUSED', 'UNMARKED'] as const;

const STATUS_LABELS: Record<string, string> = {
    ...THEORY_ATTENDANCE_STATUS_LABELS,
    UNMARKED: 'Nie dotyczy',
};

type AttendanceState = Record<string, string>;

const buildInitialState = (detail: TheorySessionDetail): AttendanceState => {
    const marked = new Map(
        detail.attendance.map((entry) => [entry.enrollmentUuid, entry.status]),
    );
    return Object.fromEntries(
        detail.candidates.map((candidate) => [
            candidate.enrollmentUuid,
            marked.get(candidate.enrollmentUuid) ?? 'UNMARKED',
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

/**
 * Attendance sheet of one theory class (L26-TEO-01).
 *
 * A radio group per student rather than a checkbox: "absent" and "not marked
 * yet" are different answers, and a checkbox can only tell them apart by
 * convention. The whole sheet is saved in one submit, the way the register is
 * filled in the room. Marking someone absent or excused offers an optional
 * reason field; the backend has always accepted it (QA-WEB-054), the panel
 * just never asked.
 */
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
    const [state, formAction, pending] = useActionState(
        saveTheoryAttendance,
        INITIAL_STATE,
    );

    // Refreshed on failure too (QA-43): the sheet is refused when it names
    // someone the candidate list no longer holds, and the message asks the
    // lecturer to refresh. Without this the stale list stays on screen and
    // saving again reproduces the same refusal, so the only way out would be a
    // manual reload, which throws away every mark made so far.
    useFormStateToast(state, {
        onSuccess: () => router.refresh(),
        onError: () => router.refresh(),
    });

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

    const markAll = (status: string) =>
        setStatuses((current) =>
            Object.fromEntries(
                Object.keys(current).map((key) => [key, status]),
            ),
        );

    return (
        <form action={formAction} className="space-y-4">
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
                        onClick={() => markAll('PRESENT')}
                    >
                        Zaznacz wszystkich obecnych
                    </Button>
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => markAll('UNMARKED')}
                    >
                        Wyczyść listę
                    </Button>
                </div>
            )}

            <ul className="space-y-2">
                {detail.candidates.map((candidate) => (
                    <li
                        key={candidate.enrollmentUuid}
                        className="bg-card rounded-lg border p-3"
                    >
                        <input
                            type="hidden"
                            name="enrollmentUuid"
                            value={candidate.enrollmentUuid}
                        />
                        <input
                            type="hidden"
                            name={`status:${candidate.enrollmentUuid}`}
                            value={
                                statuses[candidate.enrollmentUuid] ?? 'UNMARKED'
                            }
                        />
                        <input
                            type="hidden"
                            name={`note:${candidate.enrollmentUuid}`}
                            value={
                                // Kept in state so the text survives toggling
                                // the status back and forth, but only
                                // submitted while a reason still applies: a
                                // student flipped back to present should not
                                // carry someone's old absence note onto a
                                // record that says nothing was wrong.
                                NOTE_ELIGIBLE_STATUSES.has(
                                    statuses[candidate.enrollmentUuid] ??
                                        'UNMARKED',
                                )
                                    ? (notes[candidate.enrollmentUuid] ?? '')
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
                                    const active =
                                        (statuses[candidate.enrollmentUuid] ??
                                            'UNMARKED') === option;
                                    return (
                                        <Button
                                            key={option}
                                            type="button"
                                            size="sm"
                                            variant={
                                                active ? 'default' : 'outline'
                                            }
                                            role="radio"
                                            aria-checked={active}
                                            disabled={!detail.canManage}
                                            onClick={() =>
                                                setStatuses((current) => ({
                                                    ...current,
                                                    [candidate.enrollmentUuid]:
                                                        option,
                                                }))
                                            }
                                        >
                                            {safeGet(STATUS_LABELS, option) ??
                                                option}
                                        </Button>
                                    );
                                })}
                            </div>
                        </fieldset>
                        {NOTE_ELIGIBLE_STATUSES.has(
                            statuses[candidate.enrollmentUuid] ?? 'UNMARKED',
                        ) && (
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
                                        notes[candidate.enrollmentUuid] ?? ''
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
                ))}
            </ul>

            {archivedEntries.length > 0 && (
                <section className="space-y-2">
                    <h3 className="font-heading text-label">
                        Kursanci spoza aktywnej listy
                    </h3>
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
                <Button type="submit" disabled={pending}>
                    {pending && <Spinner />}
                    Zapisz obecność
                </Button>
            ) : (
                <p className="text-muted-foreground text-xs">
                    Obecność zapisuje biuro albo instruktor prowadzący te
                    zajęcia.
                </p>
            )}
        </form>
    );
};
