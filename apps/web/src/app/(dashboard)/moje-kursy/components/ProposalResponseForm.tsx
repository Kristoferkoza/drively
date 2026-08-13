'use client';

import { useActionState } from 'react';
import { useRouter } from 'next/navigation';

import { CheckCircle2, XCircle } from 'lucide-react';

import { Button } from '@/components/ui/button';

import { useFormStateToast } from '@/hooks/useFormStateToast';
import type { FormState } from '@/types/formState';

interface ProposalResponseFormProps {
    courseUuid: string;
    /** Hidden field the action reads the entity id from (lesson vs proposal). */
    entityFieldName: 'proposalUuid' | 'lessonUuid';
    entityUuid: string;
    accepted: boolean;
    acceptLabel: string;
    declineLabel: string;
    action: (prev: FormState, formData: FormData) => Promise<FormState>;
}

const initialState: FormState = { success: false };

/**
 * One accept/decline form for course proposals. The instructor-change and the
 * lesson-reschedule flows were byte-identical apart from the hidden field name
 * and the button labels, so they share this component and pass those in.
 */
export const ProposalResponseForm = ({
    courseUuid,
    entityFieldName,
    entityUuid,
    accepted,
    acceptLabel,
    declineLabel,
    action,
}: ProposalResponseFormProps) => {
    const router = useRouter();
    const [state, formAction, pending] = useActionState(action, initialState);

    useFormStateToast(state, {
        onSuccess: () => router.refresh(),
    });

    return (
        <form action={formAction}>
            <input type="hidden" name="courseUuid" value={courseUuid} />
            <input type="hidden" name={entityFieldName} value={entityUuid} />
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
                {accepted ? acceptLabel : declineLabel}
            </Button>
        </form>
    );
};
