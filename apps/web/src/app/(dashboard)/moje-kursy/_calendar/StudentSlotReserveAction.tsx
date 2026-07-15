'use client';

import { useActionState } from 'react';
import { useRouter } from 'next/navigation';

import { Info, Send } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';

import { useFormStateToast } from '@/hooks/useFormStateToast';
import type { FormState } from '@/types/formState';

import { reserveMyCourseLessonAction } from '../lib/actions';

const initialState: FormState = { success: false };

interface StudentSlotReserveActionProps {
    courseUuid: string;
    bookableSlotUuid: string;
    canReserve: boolean;
}

/**
 * Reserve button rendered inside a bookable-slot drawer on the learner calendar.
 *
 * The learner only ever submits the materialized `bookableSlotUuid`; the backend
 * resolves the exact start, end and vehicle and revalidates capacity, so the
 * calendar never lets the learner invent an arbitrary lesson time.
 */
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

    return (
        <form action={formAction} className="w-full">
            <input type="hidden" name="courseUuid" value={courseUuid} />
            <input
                type="hidden"
                name="bookableSlotUuid"
                value={bookableSlotUuid}
            />
            <Button type="submit" disabled={pending} className="w-full">
                {pending ? (
                    <Spinner />
                ) : (
                    <Send className="size-4" aria-hidden="true" />
                )}
                Zarezerwuj ten termin
            </Button>
        </form>
    );
};
