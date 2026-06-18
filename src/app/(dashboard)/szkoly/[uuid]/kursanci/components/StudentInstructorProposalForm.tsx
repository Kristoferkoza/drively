'use client';

import { useRouter } from 'next/navigation';

import { Send } from 'lucide-react';

import {
    SingleSelectFormField,
    TextareaFormField,
} from '@/components/form-fields';
import { Button } from '@/components/ui/button';
import { Form } from '@/components/ui/form';
import { Spinner } from '@/components/ui/spinner';

import { useFormStateToast } from '@/hooks/useFormStateToast';
import { useHookFormActionState } from '@/hooks/useHookFormActionState';

import { createStudentInstructorProposal } from '../lib/actions';
import {
    studentInstructorProposalSchema,
    type InstructorAssignmentProposalReason,
    type SchoolStudentDetail,
    type StudentInstructorOption,
} from '../lib/schemas';

interface StudentInstructorProposalFormProps {
    schoolUuid: string;
    courseUuid: string;
    instructor: SchoolStudentDetail['instructor'];
    options: StudentInstructorOption[];
    hasPendingProposal: boolean;
}

const proposalReasonOptions: Array<{
    value: InstructorAssignmentProposalReason;
    label: string;
}> = [
    { value: 'LONG_WAIT', label: 'Krótszy czas oczekiwania' },
    { value: 'VACATION', label: 'Urlop lub nieobecność instruktora' },
    { value: 'NO_AVAILABILITY', label: 'Brak wolnych terminów' },
    { value: 'ORGANIZATION_CHANGE', label: 'Zmiana organizacyjna' },
    { value: 'OTHER', label: 'Inny powód' },
];

export const StudentInstructorProposalForm = ({
    schoolUuid,
    courseUuid,
    instructor,
    options,
    hasPendingProposal,
}: StudentInstructorProposalFormProps) => {
    const router = useRouter();
    const { form, formRef, handleSubmit, state, pending } =
        useHookFormActionState({
            action: createStudentInstructorProposal,
            schema: studentInstructorProposalSchema,
            defaultFormValues: {
                schoolUuid,
                courseUuid,
                instructorUuid: '',
                reason: 'LONG_WAIT',
                message: '',
            },
        });

    useFormStateToast(state, {
        onSuccess: () => {
            router.refresh();
            form.reset({
                schoolUuid,
                courseUuid,
                instructorUuid: '',
                reason: 'LONG_WAIT',
                message: '',
            });
        },
    });

    const instructorOptions = options.map((item) => ({
        value: item.uuid,
        label: `${item.fullName} · ${item.categories.join(', ')}`,
        disabled: item.uuid === instructor.uuid,
    }));

    if (hasPendingProposal) {
        return (
            <p className="text-muted-foreground text-sm">
                Kursant ma aktywną propozycję. Anuluj ją przed wysłaniem
                kolejnej.
            </p>
        );
    }

    if (instructorOptions.length === 0) {
        return (
            <p className="text-muted-foreground text-sm">
                Brak dostępnych instruktorów dla kategorii tego kursu.
            </p>
        );
    }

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
                    label="Proponowany instruktor"
                    placeholder="Wybierz instruktora"
                    showClearOption={false}
                    options={instructorOptions}
                />
                <SingleSelectFormField
                    control={form.control}
                    name="reason"
                    label="Powód propozycji"
                    placeholder="Wybierz powód"
                    showClearOption={false}
                    options={proposalReasonOptions}
                />
                <TextareaFormField
                    control={form.control}
                    name="message"
                    label="Wiadomość dla kursanta"
                    placeholder="Np. ten instruktor ma szybsze wolne terminy i prowadzi tę samą kategorię."
                    textareaClassName="min-h-24"
                />
                <p className="text-muted-foreground text-xs">
                    Propozycja będzie ważna 7 dni. Po akceptacji kursant zostanie
                    przypisany do wskazanego instruktora.
                </p>
                <Button type="submit" size="sm" disabled={pending}>
                    {pending ? (
                        <Spinner />
                    ) : (
                        <Send className="size-4" aria-hidden="true" />
                    )}
                    Wyślij propozycję
                </Button>
            </form>
        </Form>
    );
};
