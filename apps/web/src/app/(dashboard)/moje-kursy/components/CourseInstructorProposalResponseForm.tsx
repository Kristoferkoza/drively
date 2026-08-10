'use client';

import { useActionState } from 'react';
import { useRouter } from 'next/navigation';

import { CheckCircle2, XCircle } from 'lucide-react';

import { Button } from '@/components/ui/button';

import { useFormStateToast } from '@/hooks/useFormStateToast';
import type { FormState } from '@/types/formState';

interface CourseInstructorProposalResponseFormProps {
    courseUuid: string;
    proposalUuid: string;
    accepted: boolean;
    action: (prev: FormState, formData: FormData) => Promise<FormState>;
}

const initialState: FormState = { success: false };

export const CourseInstructorProposalResponseForm = ({
    courseUuid,
    proposalUuid,
    accepted,
    action,
}: CourseInstructorProposalResponseFormProps) => {
    const router = useRouter();
    const [state, formAction, pending] = useActionState(action, initialState);

    useFormStateToast(state, {
        onSuccess: () => router.refresh(),
    });

    return (
        <form action={formAction}>
            <input type="hidden" name="courseUuid" value={courseUuid} />
            <input type="hidden" name="proposalUuid" value={proposalUuid} />
            <input
                type="hidden"
                name="accepted"
                value={accepted ? 'true' : 'false'}
            />
            <Button
                type="submit"
                size="sm"
                variant={accepted ? 'default' : 'outline'}
                icon={accepted ? CheckCircle2 : XCircle}
                loading={pending}
                className="w-full"
            >
                {accepted ? 'Akceptuję zmianę' : 'Wolę poczekać'}
            </Button>
        </form>
    );
};
