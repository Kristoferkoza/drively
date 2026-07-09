'use client';

import { useRouter } from 'next/navigation';

import { XCircle } from 'lucide-react';

import { TextareaFormField } from '@/components/form-fields';
import { Button } from '@/components/ui/button';
import { Form } from '@/components/ui/form';
import { Spinner } from '@/components/ui/spinner';

import { useFormStateToast } from '@/hooks/useFormStateToast';
import { useHookFormActionState } from '@/hooks/useHookFormActionState';

import { cancelStudentInstructorProposal } from '../lib/actions';
import { studentInstructorProposalCancelSchema } from '../lib/schemas';

interface StudentInstructorProposalCancelFormProps {
    schoolUuid: string;
    courseUuid: string;
    proposalUuid: string;
}

export const StudentInstructorProposalCancelForm = ({
    schoolUuid,
    courseUuid,
    proposalUuid,
}: StudentInstructorProposalCancelFormProps) => {
    const router = useRouter();
    const { form, formRef, handleSubmit, state, pending } =
        useHookFormActionState({
            action: cancelStudentInstructorProposal,
            schema: studentInstructorProposalCancelSchema,
            defaultFormValues: {
                schoolUuid,
                courseUuid,
                proposalUuid,
                note: '',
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
                <input
                    type="hidden"
                    value={proposalUuid}
                    {...form.register('proposalUuid')}
                />
                <TextareaFormField
                    control={form.control}
                    name="note"
                    label="Powód anulowania"
                    placeholder="Np. instruktor nie ma już wolnych terminów."
                    textareaClassName="min-h-20"
                />
                <Button
                    type="submit"
                    size="sm"
                    variant="outline"
                    disabled={pending}
                >
                    {pending ? (
                        <Spinner />
                    ) : (
                        <XCircle className="size-4" aria-hidden="true" />
                    )}
                    Anuluj propozycję
                </Button>
            </form>
        </Form>
    );
};
