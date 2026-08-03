'use client';

import { useActionState, useState } from 'react';
import { useRouter } from 'next/navigation';

import { CircleCheckBig, TriangleAlert } from 'lucide-react';

import { DateTime } from '@/components/time/DateTime';
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';

import { useFormStateToast } from '@/hooks/useFormStateToast';
import type { FormState } from '@/types/formState';

import { closeStudentCourse } from '../lib/actions';
import type { CourseClosureState } from '../lib/courseClosureSchemas';

const INITIAL_STATE: FormState = { success: false };

// The confirmation button lives inside AlertDialogContent, which Radix renders
// through a portal into document.body — outside the form in the DOM. Without
// this explicit form owner the click would only close the dialog and the
// closure would never be submitted.
const CLOSURE_FORM_ID = 'close-course-form';

/**
 * Close a course (L26-KUR-03).
 *
 * The confirmation names the consequence rather than asking "are you sure":
 * closing writes the training-register entry and starts the 14-day reporting
 * clock, and the panel offers no way back — a course that resumes is a new
 * enrollment.
 */
export const StudentCourseClosureCard = ({
    state,
    schoolSlug,
    courseUuid,
    canClose,
}: {
    state: CourseClosureState | null;
    schoolSlug: string;
    courseUuid: string;
    canClose: boolean;
}) => {
    const router = useRouter();
    const [reason, setReason] = useState('COMPLETED');
    const [note, setNote] = useState('');
    const [formState, formAction, pending] = useActionState(
        closeStudentCourse,
        INITIAL_STATE,
    );

    useFormStateToast(formState, { onSuccess: () => router.refresh() });

    if (!state) return null;

    if (state.closedAt) {
        const reasonLabel =
            state.reasons.find((option) => option.value === state.closureReason)
                ?.label ?? state.closureReason;

        return (
            <div className="bg-card space-y-3 rounded-lg border p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                    <h2 className="font-heading text-sm font-bold">
                        Zakończenie kursu
                    </h2>
                    <Badge variant="secondary">{reasonLabel}</Badge>
                </div>
                <dl className="grid gap-2 text-sm sm:grid-cols-3">
                    <div>
                        <dt className="text-muted-foreground text-xs">
                            Data zamknięcia
                        </dt>
                        <dd>
                            <DateTime date={state.closedAt} format="date" />
                        </dd>
                    </div>
                    <div>
                        <dt className="text-muted-foreground text-xs">
                            Zrealizowane godziny
                        </dt>
                        <dd>
                            teoria {state.closedTheoryHours ?? 0}, praktyka{' '}
                            {state.closedPracticeHours ?? '0'}
                        </dd>
                    </div>
                    <div>
                        <dt className="text-muted-foreground text-xs">
                            Zamknął
                        </dt>
                        <dd>{state.closedByName || 'Kierownik szkoły'}</dd>
                    </div>
                </dl>
                {state.closureNote && (
                    <p className="text-muted-foreground text-xs">
                        {state.closureNote}
                    </p>
                )}
                <p className="text-muted-foreground text-xs">
                    Wpis trafił do książki ewidencji osób szkolonych. Wznowienie
                    szkolenia wymaga nowego zapisu.
                </p>
            </div>
        );
    }

    return (
        <div className="bg-card space-y-3 rounded-lg border p-4">
            <h2 className="font-heading text-sm font-bold">
                Zakończenie kursu
            </h2>
            <p className="text-muted-foreground text-xs">
                Zamknięcie kursu zapisuje liczbę zrealizowanych godzin i datę w
                książce ewidencji oraz uruchamia 14-dniowy termin zgłoszenia
                danych staroście.
            </p>

            {canClose ? (
                <form
                    id={CLOSURE_FORM_ID}
                    action={formAction}
                    className="space-y-3"
                >
                    <input type="hidden" name="schoolSlug" value={schoolSlug} />
                    <input type="hidden" name="courseUuid" value={courseUuid} />
                    <input type="hidden" name="reason" value={reason} />
                    <input type="hidden" name="note" value={note} />

                    <fieldset className="space-y-2">
                        <legend className="text-xs font-bold">
                            Powód zakończenia
                        </legend>
                        {/* radio without radiogroup is a radio nobody can
                            arrow through: the group is what makes the set one
                            control instead of several buttons. */}
                        <div
                            role="radiogroup"
                            aria-label="Powód zakończenia"
                            className="flex flex-wrap gap-2"
                        >
                            {state.reasons.map((option) => (
                                <Button
                                    key={option.value}
                                    type="button"
                                    size="sm"
                                    variant={
                                        reason === option.value
                                            ? 'default'
                                            : 'outline'
                                    }
                                    role="radio"
                                    aria-checked={reason === option.value}
                                    onClick={() => setReason(option.value)}
                                >
                                    {option.value === 'COMPLETED' ? (
                                        <CircleCheckBig
                                            className="size-4"
                                            aria-hidden="true"
                                        />
                                    ) : (
                                        <TriangleAlert
                                            className="size-4"
                                            aria-hidden="true"
                                        />
                                    )}
                                    {option.label}
                                </Button>
                            ))}
                        </div>
                    </fieldset>

                    <div className="space-y-1">
                        <Label htmlFor="closure-note" className="text-xs">
                            Notatka (opcjonalnie)
                        </Label>
                        <Input
                            id="closure-note"
                            value={note}
                            onChange={(event) => setNote(event.target.value)}
                            placeholder="Np. kursant zrezygnował po 10 godzinach."
                        />
                    </div>

                    <AlertDialog>
                        <AlertDialogTrigger asChild>
                            <Button
                                type="button"
                                variant="destructive"
                                size="sm"
                                disabled={pending}
                            >
                                {pending && <Spinner />}
                                Zamknij kurs
                            </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                            <AlertDialogHeader>
                                <AlertDialogTitle>
                                    Zamknąć kurs bez możliwości cofnięcia?
                                </AlertDialogTitle>
                                <AlertDialogDescription>
                                    Zapiszemy datę i zrealizowane godziny w
                                    książce ewidencji, a kurs przestanie
                                    przyjmować nowe jazdy. Wznowienie szkolenia
                                    będzie wymagało nowego zapisu kursanta.
                                </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                                <AlertDialogCancel>Anuluj</AlertDialogCancel>
                                <AlertDialogAction
                                    type="submit"
                                    form={CLOSURE_FORM_ID}
                                >
                                    Zamknij kurs
                                </AlertDialogAction>
                            </AlertDialogFooter>
                        </AlertDialogContent>
                    </AlertDialog>
                </form>
            ) : (
                <p className="text-muted-foreground text-xs">
                    Kurs zamyka kierownik szkoły.
                </p>
            )}
        </div>
    );
};
