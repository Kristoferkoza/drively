'use client';

import { useActionState } from 'react';

import { Send } from 'lucide-react';

import { Button } from '@/components/ui/button';

import { useFormStateToast } from '@/hooks/use-form-state-toast';

import { sendStudentInvitation } from '../lib/actions';

// Only while nobody has used the account the school made. Once a password is set
// the account is theirs, and a school able to trigger a password link for it
// would turn a learner relation into a lever on somebody else's login.
export const StudentInvitationButton = ({
    schoolSlug,
    courseUuid,
}: {
    schoolSlug: string;
    courseUuid: string;
}) => {
    const [state, action, pending] = useActionState(sendStudentInvitation, {
        success: false,
    });

    useFormStateToast(state);

    return (
        <form action={action}>
            <input type="hidden" name="schoolSlug" value={schoolSlug} />
            <input type="hidden" name="courseUuid" value={courseUuid} />
            <Button
                type="submit"
                variant="outline"
                size="sm"
                icon={Send}
                loading={pending}
            >
                Wyślij zaproszenie do konta
            </Button>
        </form>
    );
};
