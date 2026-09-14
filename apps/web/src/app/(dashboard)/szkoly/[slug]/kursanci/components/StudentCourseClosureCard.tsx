'use client';

import { useRouter } from 'next/navigation';

import { CircleCheckBig, TriangleAlert } from 'lucide-react';

import { Heading } from '@/components/Heading';
import { InputFormField } from '@/components/form-fields';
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
import { Form } from '@/components/ui/form';
import { Spinner } from '@/components/ui/spinner';

import { useFormStateToast } from '@/hooks/use-form-state-toast';
import { useHookFormActionState } from '@/hooks/use-hook-form-action-state';

import { closeStudentCourse } from '../lib/actions';
import {
    courseClosureFormSchema,
    type CourseClosureState,
} from '../lib/schemas/course-closure';

// The confirm button lives in `AlertDialogContent`, which Radix portals outside
// the form, so without an explicit form owner the click only closes the dialog.
const CLOSURE_FORM_ID = 'close-course-form';

// The confirmation names the consequence: closing writes the training-register
// entry and starts the 14-day reporting clock, with no way back, since a course
// that resumes is a new enrollment.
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
    const {
        form,
        formRef,
        handleSubmit,
        state: formState,
        pending,
    } = useHookFormActionState({
        action: closeStudentCourse,
        schema: courseClosureFormSchema,
        defaultFormValues: {
            schoolSlug,
            courseUuid,
            reason: 'COMPLETED',
            note: '',
        },
    });
    const reason = form.watch('reason');

    useFormStateToast(formState, { onSuccess: () => router.refresh() });

    if (!state) return null;

    if (state.closedAt) {
        const reasonLabel =
            state.reasons.find((option) => option.value === state.closureReason)
                ?.label ?? state.closureReason;

        return (
            <div className="bg-card space-y-3 rounded-lg border p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                    <Heading level={2} size="sm">
                        Zakończenie kursu
                    </Heading>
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
            <Heading level={2} size="sm">
                Zakończenie kursu
            </Heading>
            <p className="text-muted-foreground text-xs">
                Zamknięcie kursu zapisuje liczbę zrealizowanych godzin i datę w
                książce ewidencji oraz uruchamia 14-dniowy termin zgłoszenia
                danych staroście.
            </p>

            {canClose ? (
                <Form {...form}>
                    <form
                        id={CLOSURE_FORM_ID}
                        method="post"
                        ref={formRef}
                        onSubmit={handleSubmit}
                        className="space-y-3"
                        noValidate
                    >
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
                                        icon={
                                            option.value === 'COMPLETED'
                                                ? CircleCheckBig
                                                : TriangleAlert
                                        }
                                        onClick={() =>
                                            form.setValue(
                                                'reason',
                                                option.value,
                                                { shouldDirty: true },
                                            )
                                        }
                                    >
                                        {option.label}
                                    </Button>
                                ))}
                            </div>
                        </fieldset>

                        <InputFormField
                            control={form.control}
                            name="note"
                            label="Notatka (opcjonalnie)"
                            labelClassName="text-xs"
                            placeholder="Np. kursant zrezygnował po 10 godzinach."
                            description="Kursant zobaczy tę notatkę na swoim koncie, przy zamkniętym kursie."
                        />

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
                                        przyjmować nowe jazdy. Wznowienie
                                        szkolenia będzie wymagało nowego zapisu
                                        kursanta.
                                    </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                    <AlertDialogCancel>
                                        Anuluj
                                    </AlertDialogCancel>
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
                </Form>
            ) : (
                <p className="text-muted-foreground text-xs">
                    Kurs zamyka kierownik szkoły.
                </p>
            )}
        </div>
    );
};
