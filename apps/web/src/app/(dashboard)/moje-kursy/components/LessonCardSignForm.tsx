'use client';

import { useActionState } from 'react';
import { useRouter } from 'next/navigation';

import { PenLine } from 'lucide-react';

import { ConfirmDialog } from '@/components/ConfirmDialog';
import { Button } from '@/components/ui/button';

import { useFormStateToast } from '@/hooks/use-form-state-toast';
import type { FormState } from '@/types/form-state';

interface LessonCardSignFormProps {
    courseUuid: string;
    lessonUuid: string;
    lessonLabel: string;
    action: (prev: FormState, formData: FormData) => Promise<FormState>;
}

const initialState: FormState = { success: false };

export const LessonCardSignForm = ({
    courseUuid,
    lessonUuid,
    lessonLabel,
    action,
}: LessonCardSignFormProps) => {
    const router = useRouter();
    const [state, formAction, pending] = useActionState(action, initialState);
    const formId = `sign-lesson-card-${lessonUuid}`;

    useFormStateToast(state, {
        onSuccess: () => router.refresh(),
    });

    return (
        <>
            <form id={formId} action={formAction}>
                <input type="hidden" name="courseUuid" value={courseUuid} />
                <input type="hidden" name="lessonUuid" value={lessonUuid} />
            </form>
            <ConfirmDialog
                trigger={
                    <Button
                        type="button"
                        icon={PenLine}
                        loading={pending}
                        className="w-full sm:w-auto"
                    >
                        Podpisz kartę
                    </Button>
                }
                title={`Podpisać kartę jazdy ${lessonLabel}?`}
                description="Podpisujesz swoim kontem, tak samo jak podpisem na papierze. Potwierdzasz, że jazda odbyła się w podanym czasie i wymiarze. Podpisu nie da się wycofać, a poprawkę zgłasza się szkole jako korektę wpisu."
                cancelLabel="Jeszcze nie"
                confirmLabel="Podpisuję"
                form={formId}
            />
        </>
    );
};
