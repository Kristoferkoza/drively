'use client';

import { useActionState } from 'react';

import { Send } from 'lucide-react';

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

    // Per course, because a page may carry more than one of these and a shared
    // id would point every confirm button at the first form on the page. The
    // form stays outside the dialog so `useActionState` survives the close.
    const formId = `send-student-invitation-${courseUuid}`;

    return (
        <>
            <form id={formId} action={action}>
                <input type="hidden" name="schoolSlug" value={schoolSlug} />
                <input type="hidden" name="courseUuid" value={courseUuid} />
            </form>
            <AlertDialog>
                <AlertDialogTrigger asChild>
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        icon={Send}
                        loading={pending}
                    >
                        Wyślij zaproszenie do konta
                    </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>
                            Wysłać zaproszenie do konta?
                        </AlertDialogTitle>
                        <AlertDialogDescription>
                            Kursant dostanie wiadomość z linkiem do ustawienia
                            hasła. Wysłanej wiadomości nie da się cofnąć.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Anuluj</AlertDialogCancel>
                        <AlertDialogAction type="submit" form={formId}>
                            Wyślij zaproszenie
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    );
};
