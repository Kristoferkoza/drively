'use client';

import { useActionState } from 'react';
import { useRouter } from 'next/navigation';

import { CheckCircle2, XCircle } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';

import { useFormStateToast } from '@/hooks/useFormStateToast';
import type { FormState } from '@/types/formState';

interface CourseLessonProposalResponseFormProps {
    courseUuid: string;
    lessonUuid: string;
    accepted: boolean;
    action: (prev: FormState, formData: FormData) => Promise<FormState>;
}

const initialState: FormState = { success: false };

export const CourseLessonProposalResponseForm = ({
    courseUuid,
    lessonUuid,
    accepted,
    action,
}: CourseLessonProposalResponseFormProps) => {
    const router = useRouter();
    const [state, formAction, pending] = useActionState(action, initialState);

    useFormStateToast(state, {
        onSuccess: () => router.refresh(),
    });

    return (
        <form action={formAction}>
            <input type="hidden" name="courseUuid" value={courseUuid} />
            <input type="hidden" name="lessonUuid" value={lessonUuid} />
            <input
                type="hidden"
                name="accepted"
                value={accepted ? 'true' : 'false'}
            />
            <Button
                type="submit"
                size="sm"
                variant={accepted ? 'default' : 'outline'}
                disabled={pending}
                className="w-full"
            >
                {pending ? (
                    <Spinner />
                ) : accepted ? (
                    <CheckCircle2 className="size-4" aria-hidden="true" />
                ) : (
                    <XCircle className="size-4" aria-hidden="true" />
                )}
                {accepted ? 'Potwierdź termin' : 'Odrzuć propozycję'}
            </Button>
        </form>
    );
};
