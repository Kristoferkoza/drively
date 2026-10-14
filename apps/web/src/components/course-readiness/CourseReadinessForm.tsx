'use client';

import { useRouter } from 'next/navigation';

import { Save } from 'lucide-react';

import { NoticeBox } from '@/components/NoticeBox';
import {
    CheckboxFormField,
    DatePickerFormField,
    TextareaFormField,
} from '@/components/form-fields';
import { Button } from '@/components/ui/button';
import { Form } from '@/components/ui/form';

import { useFormStateToast } from '@/hooks/use-form-state-toast';
import { useHookFormActionState } from '@/hooks/use-hook-form-action-state';
import {
    courseReadinessUpdateSchema,
    type CourseReadiness,
} from '@/lib/course-readiness/schemas';
import { formatDate } from '@/lib/formatters/date';
import type { FormState } from '@/types/form-state';

interface CourseReadinessFormProps {
    readiness: CourseReadiness;
    action: (_prev: FormState, formData: FormData) => Promise<FormState>;
}

// The date is the answer to "where is this student's profile now", so it is
// shown next to the tick rather than hidden behind it.
const formatPkkDate = (value: Date | null): string =>
    value ? `Odnotowano ${formatDate(value)}.` : '';

// `dateSchema` parses the backend's date as UTC midnight, so the round trip
// through the picker has to read the UTC calendar date back. A visitor west of
// UTC reading local time would otherwise see, and resave, the day before.
const toDateInputValue = (value: Date | null): string =>
    value ? value.toISOString().slice(0, 10) : '';

export const CourseReadinessForm = ({
    readiness,
    action,
}: CourseReadinessFormProps) => {
    const router = useRouter();
    const { pkkHeldByAnotherSchool } = readiness.manual;
    const storedValues = {
        pkkDownloaded: pkkHeldByAnotherSchool
            ? undefined
            : readiness.manual.pkkDownloadedAt !== null,
        pkkReturned: pkkHeldByAnotherSchool
            ? undefined
            : readiness.manual.pkkReturnedAt !== null,
        medicalCertificateValidUntil: toDateInputValue(
            readiness.manual.medicalCertificateValidUntil,
        ),
        theoryCompleted: readiness.manual.theoryCompleted,
        theoryPassedInWord: readiness.manual.theoryPassedInWord,
        firstAidCompleted: readiness.manual.firstAidCompleted,
        internalExamRequired: readiness.manual.internalExamRequired,
        internalTheoryExamPassed: readiness.manual.internalTheoryExamPassed,
        internalPracticalExamPassed:
            readiness.manual.internalPracticalExamPassed,
        notes: readiness.notes,
    };
    // After a refused stale save the action revalidates, and the fields then show
    // what the other save stored.
    const { form, formRef, handleSubmit, state, pending } =
        useHookFormActionState({
            action,
            schema: courseReadinessUpdateSchema,
            defaultFormValues: storedValues,
            values: storedValues,
        });

    useFormStateToast(state, { onSuccess: () => router.refresh() });

    return (
        <Form {...form}>
            <form
                method="post"
                ref={formRef}
                onSubmit={handleSubmit}
                className="space-y-4 rounded-md border p-4"
                noValidate
            >
                <input
                    type="hidden"
                    name="expectedUpdatedAt"
                    value={readiness.updatedAt?.toISOString() ?? ''}
                />
                <div className="grid gap-3 md:grid-cols-2">
                    {pkkHeldByAnotherSchool ? (
                        <NoticeBox
                            size="sm"
                            className="md:col-span-2"
                            title="Profil PKK pobrała inna szkoła"
                            description="Pobranie i zwrot odnotujesz tutaj, gdy tamta szkoła odda profil do starostwa."
                        />
                    ) : (
                        <>
                            <CheckboxFormField
                                control={form.control}
                                name="pkkDownloaded"
                                label="Profil PKK pobrany ze starostwa"
                                description={formatPkkDate(
                                    readiness.manual.pkkDownloadedAt,
                                )}
                            />
                            <CheckboxFormField
                                control={form.control}
                                name="pkkReturned"
                                label="Profil PKK zwrócony do starostwa"
                                description={
                                    formatPkkDate(
                                        readiness.manual.pkkReturnedAt,
                                    ) ||
                                    'Pakiet ukończenia czeka na tę pozycję.'
                                }
                            />
                        </>
                    )}
                    <DatePickerFormField
                        control={form.control}
                        name="medicalCertificateValidUntil"
                        label="Orzeczenie lekarskie ważne do"
                        placeholder="Bez terminu"
                    />
                    <CheckboxFormField
                        control={form.control}
                        name="theoryCompleted"
                        label="Teoria ukończona w OSK"
                    />
                    <CheckboxFormField
                        control={form.control}
                        name="theoryPassedInWord"
                        label="Teoria zdana samodzielnie w WORD"
                    />
                    <CheckboxFormField
                        control={form.control}
                        name="firstAidCompleted"
                        label="Pierwsza pomoc ukończona"
                    />
                    <CheckboxFormField
                        control={form.control}
                        name="internalExamRequired"
                        label="Szkoła wymaga egzaminu wewnętrznego"
                    />
                    <CheckboxFormField
                        control={form.control}
                        name="internalTheoryExamPassed"
                        label="Egzamin wewnętrzny teoretyczny zdany"
                    />
                    <CheckboxFormField
                        control={form.control}
                        name="internalPracticalExamPassed"
                        label="Egzamin wewnętrzny praktyczny zdany"
                    />
                </div>

                <TextareaFormField
                    control={form.control}
                    name="notes"
                    label="Notatka wewnętrzna"
                    rows={4}
                    placeholder="Dodaj informację dla pracowników szkoły..."
                />

                <Button type="submit" icon={Save} loading={pending}>
                    Zapisz checklistę
                </Button>
            </form>
        </Form>
    );
};
