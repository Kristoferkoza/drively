'use client';

import { useRouter } from 'next/navigation';

import { Save } from 'lucide-react';

import {
    SingleSelectFormField,
    TextareaFormField,
} from '@/components/form-fields';
import { Button } from '@/components/ui/button';
import { Form } from '@/components/ui/form';
import { Spinner } from '@/components/ui/spinner';

import { useFormStateToast } from '@/hooks/useFormStateToast';
import { useHookFormActionState } from '@/hooks/useHookFormActionState';

import { updateStudentInstructor } from '../lib/actions';
import {
    studentInstructorAssignmentSchema,
    type SchoolStudentDetail,
    type StudentInstructorOption,
} from '../lib/schemas';

interface StudentInstructorAssignmentFormProps {
    schoolUuid: string;
    courseUuid: string;
    instructor: SchoolStudentDetail['instructor'];
    options: StudentInstructorOption[];
}

export const StudentInstructorAssignmentForm = ({
    schoolUuid,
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
                schoolUuid,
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
                ref={formRef}
                onSubmit={handleSubmit}
                className="space-y-3"
                noValidate
            >
                <input
                    type="hidden"
                    value={schoolUuid}
                    {...form.register('schoolUuid')}
                />
                <input
                    type="hidden"
                    value={courseUuid}
                    {...form.register('courseUuid')}
                />
                <SingleSelectFormField
                    control={form.control}
                    name="instructorUuid"
                    label="Przypisany instruktor"
                    placeholder="Wybierz instruktora"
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
                <Button type="submit" size="sm" disabled={pending}>
                    {pending ? (
                        <Spinner />
                    ) : (
                        <Save className="size-4" aria-hidden="true" />
                    )}
                    Zapisz instruktora
                </Button>
            </form>
        </Form>
    );
};
