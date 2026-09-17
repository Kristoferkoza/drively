'use client';

import { useActionState } from 'react';
import { useRouter } from 'next/navigation';

import { CheckCircle2, XCircle } from 'lucide-react';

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
import type { FormState } from '@/types/form-state';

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

// Each answer reaches a real person and settles who teaches or when, so the
// wording names what the click costs. Keyed by both flow discriminators, so a
// third flow fails to compile until it writes its own wording.
const confirmations = {
    proposalUuid: {
        accept: {
            title: 'Zaakceptować zmianę instruktora?',
            description:
                'Kurs przejmie zaproponowany instruktor, a szkoła dostanie twoją odpowiedź. Kolejna zmiana będzie wymagała nowej propozycji.',
        },
        decline: {
            title: 'Zostać przy obecnym instruktorze?',
            description:
                'Szkoła dostanie informację, że wolisz poczekać, a propozycja przestanie obowiązywać.',
        },
    },
    lessonUuid: {
        accept: {
            title: 'Potwierdzić ten termin?',
            description:
                'Jazda trafi do twojego kalendarza, a instruktor zarezerwuje dla ciebie ten czas.',
        },
        decline: {
            title: 'Odrzucić proponowany termin?',
            description:
                'Ten termin przepadnie, a szkoła będzie musiała zaproponować nowy.',
        },
    },
} satisfies Record<
    ProposalResponseFormProps['entityFieldName'],
    Record<'accept' | 'decline', { title: string; description: string }>
>;

/** The instructor-change and lesson-reschedule flows differed only in a field name and labels. */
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

    const direction = accepted ? 'accept' : 'decline';
    const label = accepted ? acceptLabel : declineLabel;
    // eslint-disable-next-line security/detect-object-injection -- both keys are closed unions, not user input
    const confirmation = confirmations[entityFieldName][direction];
    // Both answers to one proposal sit side by side, so the id carries the
    // direction too: a shared name would aim both buttons at the first form.
    const formId = `proposal-response-${entityUuid}-${direction}`;

    return (
        <form id={formId} action={formAction}>
            <input type="hidden" name="courseUuid" value={courseUuid} />
            <input type="hidden" name={entityFieldName} value={entityUuid} />
            <input
                type="hidden"
                name="accepted"
                value={accepted ? 'true' : 'false'}
            />
            <AlertDialog>
                <AlertDialogTrigger asChild>
                    <Button
                        type="button"
                        size="sm"
                        variant={accepted ? 'default' : 'outline'}
                        icon={accepted ? CheckCircle2 : XCircle}
                        loading={pending}
                        className="w-full"
                    >
                        {label}
                    </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>
                            {confirmation.title}
                        </AlertDialogTitle>
                        <AlertDialogDescription>
                            {confirmation.description}
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Anuluj</AlertDialogCancel>
                        <AlertDialogAction type="submit" form={formId}>
                            {label}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </form>
    );
};
