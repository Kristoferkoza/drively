'use client';

import { useActionState } from 'react';
import { useRouter } from 'next/navigation';

import { PenLine } from 'lucide-react';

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
            <AlertDialog>
                <AlertDialogTrigger asChild>
                    <Button
                        type="button"
                        icon={PenLine}
                        loading={pending}
                        className="w-full sm:w-auto"
                    >
                        Podpisz kartę
                    </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>
                            Podpisać kartę jazdy {lessonLabel}?
                        </AlertDialogTitle>
                        <AlertDialogDescription className="text-muted-foreground text-sm">
                            Podpisujesz swoim kontem, tak samo jak podpisem na
                            papierze. Potwierdzasz, że jazda odbyła się w
                            podanym czasie i wymiarze. Podpisu nie da się
                            wycofać, a poprawkę zgłasza się szkole jako korektę
                            wpisu.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Jeszcze nie</AlertDialogCancel>
                        {/* The dialog content is portalled out of the form, so
                            the submit button reaches it by id instead. */}
                        <AlertDialogAction type="submit" form={formId}>
                            Podpisuję
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    );
};
