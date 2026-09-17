'use client';

import { useActionState } from 'react';
import { useRouter } from 'next/navigation';

import { Info, Send } from 'lucide-react';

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

import { reserveMyCourseLessonAction } from '../lib/actions';

const initialState: FormState = { success: false };

interface StudentSlotReserveActionProps {
    courseUuid: string;
    bookableSlotUuid: string;
    canReserve: boolean;
}

/** The learner submits only the slot uuid; the backend resolves start, end and vehicle. */
export const StudentSlotReserveAction = ({
    courseUuid,
    bookableSlotUuid,
    canReserve,
}: StudentSlotReserveActionProps) => {
    const router = useRouter();
    const [state, formAction, pending] = useActionState(
        reserveMyCourseLessonAction,
        initialState,
    );

    useFormStateToast(state, {
        onSuccess: () => router.refresh(),
    });

    if (!canReserve) {
        return (
            <div className="bg-muted/50 text-muted-foreground flex gap-3 rounded-md p-3 text-sm">
                <Info
                    className="text-primary-text mt-0.5 size-4 shrink-0"
                    aria-hidden="true"
                />
                <p>
                    Na ten termin brakuje godzin praktyki w kursie. Wybierz
                    krótszą jazdę albo skontaktuj się ze szkołą.
                </p>
            </div>
        );
    }

    // The grid of free slots is browsed by tapping, so the id carries the slot:
    // every slot on screen renders this form.
    const formId = `reserve-bookable-slot-${bookableSlotUuid}`;

    return (
        <form id={formId} action={formAction} className="w-full">
            <input type="hidden" name="courseUuid" value={courseUuid} />
            <input
                type="hidden"
                name="bookableSlotUuid"
                value={bookableSlotUuid}
            />
            <AlertDialog>
                <AlertDialogTrigger asChild>
                    <Button
                        type="button"
                        icon={Send}
                        loading={pending}
                        className="w-full"
                    >
                        Zarezerwuj ten termin
                    </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>
                            Zarezerwować ten termin?
                        </AlertDialogTitle>
                        <AlertDialogDescription>
                            Jazda trafi do twojego kalendarza i zajmie godziny z
                            kursu. Możesz ją później odwołać, ale po terminie z
                            polityki szkoły te godziny przepadną.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Anuluj</AlertDialogCancel>
                        <AlertDialogAction type="submit" form={formId}>
                            Zarezerwuj termin
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </form>
    );
};
