'use client';

import type { ComponentProps } from 'react';
import { useRouter } from 'next/navigation';

import { CircleCheckBig, TriangleAlert } from 'lucide-react';

import {
    DetailSectionCard,
    DetailSectionTitle,
} from '@/components/DetailSectionCard';
import { DetailItem, DetailList } from '@/components/detail-list';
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
    getUnmetRequirementLabels,
    type CompletionCertificateState,
} from '../lib/schemas/completion-certificate';
import {
    courseClosureFormSchema,
    type CourseClosureState,
} from '../lib/schemas/course-closure';

// The confirm button lives in `AlertDialogContent`, which Radix portals outside
// the form, so without an explicit form owner the click only closes the dialog.
const CLOSURE_FORM_ID = 'close-course-form';
const COMPLETION_BLOCKERS_ID = 'course-completion-blockers';

const CLOSURE_CONSEQUENCES =
    'Zapiszemy datę i zrealizowane godziny w książce ewidencji, zacznie biec 14-dniowy termin zgłoszenia danych staroście, a kurs przestanie przyjmować nowe jazdy. Wznowienie szkolenia będzie wymagało nowego zapisu kursanta.';

const ClosureConfirmation = ({
    label,
    title,
    outcome,
    icon,
    variant,
    disabled,
    describedBy,
    onOpen,
}: {
    label: string;
    title: string;
    outcome: string;
    icon: ComponentProps<typeof Button>['icon'];
    variant: 'default' | 'destructive';
    disabled: boolean;
    describedBy?: string;
    onOpen: () => void;
}) => (
    <AlertDialog>
        <AlertDialogTrigger asChild>
            <Button
                type="button"
                size="sm"
                variant={
                    variant === 'destructive'
                        ? 'destructive-outline'
                        : 'default'
                }
                icon={icon}
                disabled={disabled}
                aria-describedby={describedBy}
                onClick={onOpen}
            >
                {label}
            </Button>
        </AlertDialogTrigger>
        <AlertDialogContent variant={variant}>
            <AlertDialogHeader>
                <AlertDialogTitle>{title}</AlertDialogTitle>
                <AlertDialogDescription>
                    {outcome} {CLOSURE_CONSEQUENCES}
                </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
                <AlertDialogCancel>Anuluj</AlertDialogCancel>
                <AlertDialogAction type="submit" form={CLOSURE_FORM_ID}>
                    {label}
                </AlertDialogAction>
            </AlertDialogFooter>
        </AlertDialogContent>
    </AlertDialog>
);

// Completing waits for the statutory conditions, interrupting never does. The
// unmet ones are listed in the open, since a disabled button's tooltip opens
// neither from the keyboard nor by touch.
export const StudentCourseClosureCard = ({
    state,
    schoolSlug,
    courseUuid,
    canClose,
    completionRequirements,
}: {
    state: CourseClosureState | null;
    schoolSlug: string;
    courseUuid: string;
    canClose: boolean;
    completionRequirements: CompletionCertificateState['requirements'];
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
        defaultFormValues: { schoolSlug, courseUuid, note: '' },
    });

    useFormStateToast(formState, { onSuccess: () => router.refresh() });

    if (!state) return null;

    if (state.closedAt) {
        const reasonLabel =
            state.reasons.find((option) => option.value === state.closureReason)
                ?.label ?? state.closureReason;

        return (
            <DetailSectionCard
                header={
                    <div className="flex flex-wrap items-start justify-between gap-2">
                        <DetailSectionTitle>
                            Zakończenie kursu
                        </DetailSectionTitle>
                        <Badge variant="secondary">{reasonLabel}</Badge>
                    </div>
                }
            >
                <DetailList columns={3}>
                    <DetailItem label="Data zamknięcia">
                        <DateTime date={state.closedAt} format="date" />
                    </DetailItem>
                    <DetailItem label="Zrealizowane godziny">
                        teoria {state.closedTheoryHours ?? 0}, praktyka{' '}
                        {state.closedPracticeHours ?? '0'}
                    </DetailItem>
                    <DetailItem label="Zamknął">
                        {state.closedByName || 'Kierownik szkoły'}
                    </DetailItem>
                </DetailList>
                {state.closureNote && (
                    <p className="text-muted-foreground text-xs">
                        {state.closureNote}
                    </p>
                )}
                <p className="text-muted-foreground text-xs">
                    Wpis trafił do książki ewidencji osób szkolonych. Wznowienie
                    szkolenia wymaga nowego zapisu.
                </p>
            </DetailSectionCard>
        );
    }

    const completionBlockers = getUnmetRequirementLabels(
        completionRequirements,
    );
    const completionBlocked = completionBlockers.length > 0;

    return (
        <DetailSectionCard
            header={<DetailSectionTitle>Zakończenie kursu</DetailSectionTitle>}
        >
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
                        <InputFormField
                            control={form.control}
                            name="note"
                            label="Notatka (opcjonalnie)"
                            labelClassName="text-xs"
                            placeholder="Np. kursant zrezygnował po 10 godzinach."
                            description="Kursant zobaczy tę notatkę na swoim koncie, przy zamkniętym kursie."
                        />

                        <div className="flex flex-wrap items-center gap-2">
                            <ClosureConfirmation
                                label="Zakończ szkolenie"
                                title="Zakończyć szkolenie?"
                                outcome="Szkolenie zostanie wpisane jako ukończone."
                                icon={CircleCheckBig}
                                variant="default"
                                disabled={pending || completionBlocked}
                                describedBy={
                                    completionBlocked
                                        ? COMPLETION_BLOCKERS_ID
                                        : undefined
                                }
                                onOpen={() =>
                                    form.setValue('reason', 'COMPLETED')
                                }
                            />
                            <ClosureConfirmation
                                label="Przerwij szkolenie"
                                title="Przerwać szkolenie?"
                                outcome="Szkolenie zostanie wpisane jako przerwane."
                                icon={TriangleAlert}
                                variant="destructive"
                                disabled={pending}
                                onOpen={() =>
                                    form.setValue('reason', 'INTERRUPTED')
                                }
                            />
                            {pending && <Spinner />}
                        </div>

                        {completionBlocked && (
                            <div
                                id={COMPLETION_BLOCKERS_ID}
                                className="space-y-1 text-xs"
                            >
                                <p className="font-bold">
                                    Zakończenie szkolenia wymaga jeszcze:
                                </p>
                                <ul className="text-muted-foreground list-disc space-y-1 pl-4">
                                    {completionBlockers.map((label) => (
                                        <li key={label}>{label}</li>
                                    ))}
                                </ul>
                            </div>
                        )}
                    </form>
                </Form>
            ) : (
                <p className="text-muted-foreground text-xs">
                    Kurs zamyka kierownik szkoły.
                </p>
            )}
        </DetailSectionCard>
    );
};
