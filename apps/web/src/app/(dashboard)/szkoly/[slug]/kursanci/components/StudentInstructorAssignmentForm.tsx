'use client';

import { useRouter } from 'next/navigation';

import { Save } from 'lucide-react';

import {
    SearchableSelectFormField,
    TextareaFormField,
} from '@/components/form-fields';
import { Button } from '@/components/ui/button';
import { Form } from '@/components/ui/form';

import { useFormStateToast } from '@/hooks/use-form-state-toast';
import { useHookFormActionState } from '@/hooks/use-hook-form-action-state';

import { updateStudentInstructor } from '../lib/actions';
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

    return (
        <Form {...form}>
            <form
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
                <Button type="submit" size="sm" icon={Save} loading={pending}>
                    Zapisz instruktora
                </Button>
            </form>
        </Form>
    );
};
