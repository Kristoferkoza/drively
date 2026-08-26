'use client';

import { useRouter } from 'next/navigation';

import { Save } from 'lucide-react';

import {
    CheckboxFormField,
    DatePickerFormField,
    PkkNumberFormField,
    TextareaFormField,
} from '@/components/form-fields';
import { Button } from '@/components/ui/button';
import { Form } from '@/components/ui/form';

import { useFormStateToast } from '@/hooks/useFormStateToast';
import { useHookFormActionState } from '@/hooks/useHookFormActionState';
import {
    courseReadinessUpdateSchema,
    type CourseReadiness,
} from '@/lib/course-readiness/schemas';
import { formatDate } from '@/lib/formatters/date';
import { PKK_DIGITS, toPkkDigits } from '@/lib/pkk';
import type { FormState } from '@/types/formState';

interface CourseReadinessFormProps {
    readiness: CourseReadiness;
    action: (_prev: FormState, formData: FormData) => Promise<FormState>;
}

// The date is the answer to "where is this student's profile now", so it is
// shown next to the tick rather than hidden behind it (L26-FRM-03).
const formatPkkDate = (value: Date | null): string =>
    value ? `Odnotowano ${formatDate(value)}.` : '';

// `dateSchema` (`@/lib/schemas/transforms`) parses the backend's ISO date as
// UTC midnight (`new Date('2027-01-15')`), so round-tripping through the
// date-picker's `yyyy-MM-dd` wire format has to read the UTC calendar date
// back, not the browser's local one (QA-WEB-031, mirrors
// `StaffCertificatesCard`'s instructor-certificate dates): a visitor west of
// UTC reading local time would otherwise see, and resave, the day before.
const toDateInputValue = (value: Date | null): string =>
    value ? value.toISOString().slice(0, 10) : '';

export const CourseReadinessForm = ({
    readiness,
    action,
}: CourseReadinessFormProps) => {
    const router = useRouter();
    const { form, formRef, handleSubmit, state, pending } =
        useHookFormActionState({
            action,
            schema: courseReadinessUpdateSchema,
            defaultFormValues: {
                // Digits only in the form value: the slots do the grouping, and
                // a number saved earlier with spaces would otherwise land one
                // character per box and overflow the field.
                pkkNumber: toPkkDigits(readiness.manual.pkkNumber),
                pkkCompleted: readiness.manual.pkkCompleted,
                pkkDownloaded: readiness.manual.pkkDownloadedAt !== null,
                pkkReturned: readiness.manual.pkkReturnedAt !== null,
                medicalCertificateCompleted:
                    readiness.manual.medicalCertificateCompleted,
                medicalCertificateValidUntil: toDateInputValue(
                    readiness.manual.medicalCertificateValidUntil,
                ),
                guardianConsentCompleted:
                    readiness.manual.guardianConsentCompleted,
                psychologicalCertificateCompleted:
                    readiness.manual.psychologicalCertificateCompleted,
                theoryCompleted: readiness.manual.theoryCompleted,
                theoryPassedInWord: readiness.manual.theoryPassedInWord,
                firstAidCompleted: readiness.manual.firstAidCompleted,
                internalExamRequired: readiness.manual.internalExamRequired,
                internalTheoryExamPassed:
                    readiness.manual.internalTheoryExamPassed,
                internalPracticalExamPassed:
                    readiness.manual.internalPracticalExamPassed,
                notes: readiness.notes,
            },
        });

    useFormStateToast(state, {
        onSuccess: () => {
            router.refresh();
        },
    });

    return (
        <Form {...form}>
            <form
                method="post"
                ref={formRef}
                onSubmit={handleSubmit}
                className="space-y-4 rounded-md border p-4"
                noValidate
            >
                <PkkNumberFormField
                    control={form.control}
                    name="pkkNumber"
                    description={`Numer z profilu kandydata na kierowcę: ${PKK_DIGITS} cyfr. Zostaw puste, jeśli kursant jeszcze go nie ma.`}
                />

                <div className="grid gap-3 md:grid-cols-2">
                    <CheckboxFormField
                        control={form.control}
                        name="pkkCompleted"
                        label="PKK uzupełnione"
                    />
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
                            formatPkkDate(readiness.manual.pkkReturnedAt) ||
                            'Pakiet ukończenia czeka na tę pozycję.'
                        }
                    />
                    <CheckboxFormField
                        control={form.control}
                        name="medicalCertificateCompleted"
                        label="Orzeczenie lekarskie dostarczone"
                    />
                    <DatePickerFormField
                        control={form.control}
                        name="medicalCertificateValidUntil"
                        label="Orzeczenie lekarskie ważne do"
                        placeholder="Bez terminu"
                    />
                    <CheckboxFormField
                        control={form.control}
                        name="guardianConsentCompleted"
                        label="Zgoda rodzica/opiekuna dostarczona"
                        description={
                            readiness.guardianConsentRequired
                                ? 'Ten kursant jest niepełnoletni.'
                                : 'Pole opcjonalne dla pełnoletniego kursanta.'
                        }
                    />
                    {readiness.psychologicalCertificateRequired && (
                        <CheckboxFormField
                            control={form.control}
                            name="psychologicalCertificateCompleted"
                            label="Orzeczenie psychologiczne dostarczone"
                        />
                    )}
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
