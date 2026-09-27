'use client';

import { useRouter } from 'next/navigation';

import { Save } from 'lucide-react';

import { ConfirmDialog } from '@/components/ConfirmDialog';
import {
    SearchableSelectFormField,
    TextareaFormField,
} from '@/components/form-fields';
import { Button } from '@/components/ui/button';
import { Form } from '@/components/ui/form';

import { useFormStateToast } from '@/hooks/use-form-state-toast';
import { useHookFormActionState } from '@/hooks/use-hook-form-action-state';

import { updateStudentInstructor } from '../lib/actions/instructor';
import { getInstructorAssignmentConfirmation } from '../lib/instructor-assignment-confirmation';
import {
    studentInstructorAssignmentSchema,
    type SchoolStudentDetail,
    type StudentInstructorOption,
} from '../lib/schemas';

interface StudentInstructorAssignmentFormProps {
    schoolSlug: string;
    courseUuid: string;
    instructor: SchoolStudentDetail['instructor'];
    options: StudentInstructorOption[];
}

// The confirm button is portalled outside the form, so without an explicit
// form owner the click only closes the dialog.
const ASSIGNMENT_FORM_ID = 'assign-student-instructor-form';

export const StudentInstructorAssignmentForm = ({
    schoolSlug,
    courseUuid,
    instructor,
    options,
}: StudentInstructorAssignmentFormProps) => {
    const router = useRouter();
    const { form, formRef, handleSubmit, state, pending } =
        useHookFormActionState({
            action: updateStudentInstructor,
            schema: studentInstructorAssignmentSchema,
            defaultFormValues: {
                schoolSlug,
                courseUuid,
                instructorUuid: instructor.uuid ?? '',
                note: instructor.assignmentNote,
                overrideReason: '',
            },
        });

    useFormStateToast(state, {
        onSuccess: () => {
            router.refresh();
        },
    });

    const instructorOptions = options.map((item) => ({
        value: item.uuid,
        label: `${item.fullName} · ${item.categories.join(', ')}`,
    }));

    // The reason field appears exactly when the backend would refuse without it.
    const confirmation = getInstructorAssignmentConfirmation({
        currentUuid: instructor.uuid,
        selectedUuid: form.watch('instructorUuid'),
        preferredUuid: instructor.preferred.uuid,
        preferredName: instructor.preferred.name,
    });
    const { overridesPreference } = confirmation;

    return (
        <Form {...form}>
            <form
                id={ASSIGNMENT_FORM_ID}
                method="post"
                ref={formRef}
                onSubmit={handleSubmit}
                className="space-y-3"
                noValidate
            >
                <input
                    type="hidden"
                    value={schoolSlug}
                    {...form.register('schoolSlug')}
                />
                <input
                    type="hidden"
                    value={courseUuid}
                    {...form.register('courseUuid')}
                />
                <SearchableSelectFormField
                    control={form.control}
                    name="instructorUuid"
                    label="Przypisany instruktor"
                    placeholder="Wybierz instruktora"
                    searchPlaceholder="Szukaj instruktora"
                    emptyText="Nie znaleźliśmy takiego instruktora."
                    clearOptionText="Brak przypisanego instruktora"
                    options={instructorOptions}
                />
                <TextareaFormField
                    control={form.control}
                    name="note"
                    label="Notatka wewnętrzna"
                    placeholder="Np. przypisany z powodu krótszego oczekiwania"
                    textareaClassName="min-h-20"
                />
                {overridesPreference && (
                    <TextareaFormField
                        control={form.control}
                        name="overrideReason"
                        label={`Powód przypisania wbrew wyborowi kursanta (wybrał: ${instructor.preferred.name})`}
                        placeholder="Np. wybrany instruktor przebywa na długim zwolnieniu i nie wróci przed końcem kursu."
                        textareaClassName="min-h-20"
                    />
                )}

                <ConfirmDialog
                    trigger={
                        <Button
                            type="button"
                            size="sm"
                            icon={Save}
                            loading={pending}
                        >
                            Zapisz instruktora
                        </Button>
                    }
                    title={confirmation.title}
                    description={confirmation.description}
                    confirmLabel={confirmation.confirmLabel}
                    form={ASSIGNMENT_FORM_ID}
                />
            </form>
        </Form>
    );
};
