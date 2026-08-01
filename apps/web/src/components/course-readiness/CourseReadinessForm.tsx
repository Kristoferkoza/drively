'use client';

import { useRouter } from 'next/navigation';

import { REGEXP_ONLY_DIGITS } from 'input-otp';
import { Save } from 'lucide-react';

import { CheckboxFormField, TextareaFormField } from '@/components/form-fields';
import { Button } from '@/components/ui/button';
import {
    Form,
    FormControl,
    FormDescription,
    FormField,
    FormItem,
    FormLabel,
    FormMessage,
} from '@/components/ui/form';
import {
    InputOTP,
    InputOTPGroup,
    InputOTPSlot,
} from '@/components/ui/input-otp';
import { Spinner } from '@/components/ui/spinner';

import { useFormStateToast } from '@/hooks/useFormStateToast';
import { useHookFormActionState } from '@/hooks/useHookFormActionState';
import {
    PKK_DIGITS,
    PKK_GROUPS,
    toPkkDigits,
} from '@/lib/course-readiness/pkk';
import {
    courseReadinessUpdateSchema,
    type CourseReadiness,
} from '@/lib/course-readiness/schemas';
import { formatDate } from '@/lib/formatters/date';
import type { FormState } from '@/types/formState';

interface CourseReadinessFormProps {
    readiness: CourseReadiness;
    action: (_prev: FormState, formData: FormData) => Promise<FormState>;
}

// The date is the answer to "where is this student's profile now", so it is
// shown next to the tick rather than hidden behind it (L26-FRM-03).
const formatPkkDate = (value: Date | null): string =>
    value ? `Odnotowano ${formatDate(value)}.` : '';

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
                ref={formRef}
                onSubmit={handleSubmit}
                className="space-y-4 rounded-md border p-4"
                noValidate
            >
                {/* Four boxes of five, the same shape as the school code
                    field. The number is printed in those groups, so the office
                    can check a block at a time instead of counting twenty
                    characters in a row, and a slot that is still empty is
                    visible without reading anything. */}
                <FormField
                    control={form.control}
                    name="pkkNumber"
                    render={({ field }) => (
                        <FormItem>
                            <FormLabel>Numer PKK</FormLabel>
                            <FormControl>
                                <InputOTP
                                    maxLength={PKK_DIGITS}
                                    pattern={REGEXP_ONLY_DIGITS}
                                    inputMode="numeric"
                                    autoComplete="off"
                                    name={field.name}
                                    value={toPkkDigits(
                                        String(field.value ?? ''),
                                    )}
                                    onChange={field.onChange}
                                    onBlur={field.onBlur}
                                    containerClassName="flex-wrap gap-1.5"
                                >
                                    {PKK_GROUPS.map((group) => (
                                        <InputOTPGroup key={group[0]}>
                                            {group.map((index) => (
                                                <InputOTPSlot
                                                    key={index}
                                                    index={index}
                                                />
                                            ))}
                                        </InputOTPGroup>
                                    ))}
                                </InputOTP>
                            </FormControl>
                            <FormDescription>
                                Numer z profilu kandydata na kierowcę:{' '}
                                {PKK_DIGITS} cyfr. Zostaw puste, jeśli kursant
                                jeszcze go nie ma.
                            </FormDescription>
                            <FormMessage />
                        </FormItem>
                    )}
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
                    label="Notatka szkoły"
                    rows={4}
                    placeholder="Dodaj informację dla pracowników szkoły..."
                />

                <Button type="submit" disabled={pending}>
                    {pending ? (
                        <Spinner className="size-4" />
                    ) : (
                        <Save className="size-4" aria-hidden="true" />
                    )}
                    Zapisz checklistę
                </Button>
            </form>
        </Form>
    );
};
