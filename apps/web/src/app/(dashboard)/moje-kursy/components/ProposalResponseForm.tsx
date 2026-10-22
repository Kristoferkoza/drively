'use client';

import { useActionState } from 'react';
import { useRouter } from 'next/navigation';

import { CheckCircle2, XCircle } from 'lucide-react';

import { ConfirmDialog } from '@/components/ConfirmDialog';
import { Button } from '@/components/ui/button';

import { useFormStateToast } from '@/hooks/use-form-state-toast';
import type { FormState } from '@/types/form-state';

interface ProposalResponseFormProps {
    courseUuid: string;
    /** Hidden field the action reads the entity id from (lesson vs proposal). */
    entityFieldName: 'proposalUuid' | 'lessonUuid';
    entityUuid: string;
    direction: 'accept' | 'decline';
    action: (prev: FormState, formData: FormData) => Promise<FormState>;
}

const initialState: FormState = { success: false };

// Each answer reaches a real person and settles who teaches or when, so the
// wording names what the click costs. Keyed by both flow discriminators, so a
// third flow fails to compile until it writes its own wording.
const confirmations = {
    proposalUuid: {
        accept: {
            label: 'Akceptuję zmianę',
            title: 'Zaakceptować zmianę instruktora?',
            description:
                'Kurs przejmie zaproponowany instruktor, a szkoła dostanie Twoją odpowiedź. Kolejna zmiana będzie wymagała nowej propozycji.',
        },
        decline: {
            label: 'Wolę poczekać',
            title: 'Zostać przy obecnym instruktorze?',
            description:
                'Szkoła dostanie informację, że wolisz poczekać, a propozycja przestanie obowiązywać.',
        },
    },
    lessonUuid: {
        accept: {
            label: 'Potwierdź termin',
            title: 'Potwierdzić ten termin?',
            description:
                'Jazda trafi do Twojego kalendarza, a instruktor zarezerwuje dla Ciebie ten czas. Odwołać możesz ją w terminie ustalonym przez szkołę; później godziny tej jazdy przepadają.',
        },
        decline: {
            label: 'Odrzuć propozycję',
            title: 'Odrzucić proponowany termin?',
            description:
                'Ten termin przepadnie, a szkoła będzie musiała zaproponować nowy.',
        },
    },
} satisfies Record<
    ProposalResponseFormProps['entityFieldName'],
    Record<
        ProposalResponseFormProps['direction'],
        { label: string; title: string; description: string }
    >
>;

/** The instructor-change and lesson-reschedule flows differed only in a field name and labels. */
export const ProposalResponseForm = ({
    courseUuid,
    entityFieldName,
    entityUuid,
    direction,
    action,
}: ProposalResponseFormProps) => {
    const router = useRouter();
    const [state, formAction, pending] = useActionState(action, initialState);

    useFormStateToast(state, {
        onSuccess: () => router.refresh(),
    });

    const accepted = direction === 'accept';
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
            <ConfirmDialog
                trigger={
                    <Button
                        type="button"
                        size="sm"
                        variant={accepted ? 'default' : 'outline'}
                        icon={accepted ? CheckCircle2 : XCircle}
                        loading={pending}
                        className="w-full"
                    >
                        {confirmation.label}
                    </Button>
                }
                title={confirmation.title}
                description={confirmation.description}
                confirmLabel={confirmation.label}
                form={formId}
            />
        </form>
    );
};
