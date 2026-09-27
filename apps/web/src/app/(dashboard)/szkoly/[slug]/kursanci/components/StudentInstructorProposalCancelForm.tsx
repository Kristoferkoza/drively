'use client';

import { useRouter } from 'next/navigation';

import { XCircle } from 'lucide-react';

import { TextareaFormField } from '@/components/form-fields';
import { Button } from '@/components/ui/button';
import { Form } from '@/components/ui/form';

import { useFormStateToast } from '@/hooks/use-form-state-toast';
import { useHookFormActionState } from '@/hooks/use-hook-form-action-state';

import { cancelStudentInstructorProposal } from '../lib/actions/instructor';
import { studentInstructorProposalCancelSchema } from '../lib/schemas';

interface StudentInstructorProposalCancelFormProps {
    schoolSlug: string;
    courseUuid: string;
    proposalUuid: string;
}

export const StudentInstructorProposalCancelForm = ({
    schoolSlug,
    courseUuid,
    proposalUuid,
}: StudentInstructorProposalCancelFormProps) => {
    const router = useRouter();
    const { form, formRef, handleSubmit, state, pending } =
        useHookFormActionState({
            action: cancelStudentInstructorProposal,
            schema: studentInstructorProposalCancelSchema,
            defaultFormValues: {
                schoolSlug,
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
                    variant="outline"
                    size="sm"
                    icon={XCircle}
                    loading={pending}
                >
                    Anuluj propozycję
                </Button>
            </form>
        </Form>
    );
};
