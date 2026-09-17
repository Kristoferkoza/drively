'use client';

import { useRouter } from 'next/navigation';

import { Save } from 'lucide-react';

import {
    SearchableSelectFormField,
    TextareaFormField,
} from '@/components/form-fields';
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

// The confirm button lives in `AlertDialogContent`, which Radix portals outside
// the form, so without an explicit form owner the click only closes the dialog.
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

    // Seating somebody the learner did not pick is the one case the backend
    // refuses without a reason, so the field appears exactly then. Clearing the
    // assignment seats nobody, so it is not an override either.
    const selectedInstructorUuid = form.watch('instructorUuid');
    const preferredInstructorUuid = instructor.preferred.uuid;
    const overridesPreference = Boolean(
        preferredInstructorUuid &&
        selectedInstructorUuid &&
        selectedInstructorUuid !== preferredInstructorUuid,
    );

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

                <AlertDialog>
                    <AlertDialogTrigger asChild>
                        <Button
                            type="button"
                            size="sm"
                            icon={Save}
                            loading={pending}
                        >
                            Zapisz instruktora
                        </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                        <AlertDialogHeader>
                            <AlertDialogTitle>
                                {overridesPreference
                                    ? 'Przypisać wbrew wyborowi kursanta?'
                                    : 'Zapisać przypisanie instruktora?'}
                            </AlertDialogTitle>
                            <AlertDialogDescription>
                                {overridesPreference
                                    ? `Kursant wskazał ${instructor.preferred.name}. Zwykłą drogą do zmiany jest propozycja, którą kursant akceptuje. Przypisanie kogoś innego zostanie zapisane w historii kursu razem z podanym powodem.`
                                    : 'Kursant zobaczy nowego instruktora i dostanie powiadomienie o przypisaniu.'}
                            </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                            <AlertDialogCancel>Anuluj</AlertDialogCancel>
                            <AlertDialogAction
                                type="submit"
                                form={ASSIGNMENT_FORM_ID}
                            >
                                {overridesPreference
                                    ? 'Przypisz mimo to'
                                    : 'Zapisz instruktora'}
                            </AlertDialogAction>
                        </AlertDialogFooter>
                    </AlertDialogContent>
                </AlertDialog>
            </form>
        </Form>
    );
};
