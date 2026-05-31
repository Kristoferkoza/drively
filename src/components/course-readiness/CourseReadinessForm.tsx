'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

import { Save } from 'lucide-react';
import { toast } from 'sonner';

import {
    CheckboxFormField,
    InputFormField,
    TextareaFormField,
} from '@/components/form-fields';
import { Button } from '@/components/ui/button';
import { Form } from '@/components/ui/form';
import { Spinner } from '@/components/ui/spinner';

import { useHookFormActionState } from '@/hooks/useHookFormActionState';
import {
    courseReadinessUpdateSchema,
    type CourseReadiness,
} from '@/lib/course-readiness/schemas';
import type { FormState } from '@/types/formState';

interface CourseReadinessFormProps {
    readiness: CourseReadiness;
    action: (_prev: FormState, formData: FormData) => Promise<FormState>;
}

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
                pkkNumber: readiness.manual.pkkNumber,
                pkkCompleted: readiness.manual.pkkCompleted,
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

    useEffect(() => {
        if (!state.message) return;

        if (state.success) {
            toast.success(state.message);
            router.refresh();
            return;
        }

        toast.error(state.message);
    }, [router, state.message, state.success]);

    return (
        <Form {...form}>
            <form
                ref={formRef}
                onSubmit={handleSubmit}
                className="space-y-4 rounded-xl border p-4"
                noValidate
            >
                <InputFormField
                    control={form.control}
                    name="pkkNumber"
                    label="Numer PKK"
                    placeholder="np. PKK-123456"
                />

                <div className="grid gap-3 md:grid-cols-2">
                    <CheckboxFormField
                        control={form.control}
                        name="pkkCompleted"
                        label="PKK uzupełnione"
                        className="p-3"
                    />
                    <CheckboxFormField
                        control={form.control}
                        name="medicalCertificateCompleted"
                        label="Orzeczenie lekarskie dostarczone"
                        className="p-3"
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
                        className="p-3"
                    />
                    {readiness.psychologicalCertificateRequired ? (
                        <CheckboxFormField
                            control={form.control}
                            name="psychologicalCertificateCompleted"
                            label="Orzeczenie psychologiczne dostarczone"
                            className="p-3"
                        />
                    ) : null}
                    <CheckboxFormField
                        control={form.control}
                        name="theoryCompleted"
                        label="Teoria ukończona w OSK"
                        className="p-3"
                    />
                    <CheckboxFormField
                        control={form.control}
                        name="theoryPassedInWord"
                        label="Teoria zdana samodzielnie w WORD"
                        className="p-3"
                    />
                    <CheckboxFormField
                        control={form.control}
                        name="firstAidCompleted"
                        label="Pierwsza pomoc ukończona"
                        className="p-3"
                    />
                    <CheckboxFormField
                        control={form.control}
                        name="internalExamRequired"
                        label="Szkoła wymaga egzaminu wewnętrznego"
                        className="p-3"
                    />
                    <CheckboxFormField
                        control={form.control}
                        name="internalTheoryExamPassed"
                        label="Egzamin wewnętrzny teoretyczny zdany"
                        className="p-3"
                    />
                    <CheckboxFormField
                        control={form.control}
                        name="internalPracticalExamPassed"
                        label="Egzamin wewnętrzny praktyczny zdany"
                        className="p-3"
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
