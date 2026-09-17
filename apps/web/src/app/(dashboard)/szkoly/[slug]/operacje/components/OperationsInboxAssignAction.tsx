'use client';

import { useActionState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

import { CalendarPlus, UserRoundPlus } from 'lucide-react';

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
import { schoolRoutes } from '@/lib/routes';
import type { FormState } from '@/types/form-state';

import { updateStudentInstructor } from '../../kursanci/lib/actions';
import type { OperationsInboxItem } from '../lib/schemas';

const INITIAL_STATE: FormState = { success: false };

// One click, not a picker: the row already names the preferred instructor, and
// re-asking the front desk to choose them is the step worth removing. Anything
// else is a decision, and decisions belong on the student's card.
export const OperationsInboxAssignAction = ({
    item,
    schoolSlug,
}: {
    item: OperationsInboxItem;
    schoolSlug: string;
}) => {
    const router = useRouter();
    const [state, formAction, pending] = useActionState(
        updateStudentInstructor,
        INITIAL_STATE,
    );

    useFormStateToast(state, { onSuccess: () => router.refresh() });

    const cardHref = schoolRoutes.studentTab.format({
        schoolSlug,
        courseUuid: item.subjectUuid,
        tab: 'instruktor',
    });

    // Scheduling a lesson is a date, a vehicle and an instructor, not a
    // single click. The quick action opens the planning dialog directly
    // instead of pretending the decision can be made for the office.
    if (item.eventType === 'STUDENT_WITHOUT_FIRST_LESSON') {
        return (
            <Button asChild size="sm" icon={CalendarPlus}>
                <Link
                    href={`${schoolRoutes.studentTab.format({
                        schoolSlug,
                        courseUuid: item.subjectUuid,
                        tab: 'lekcje',
                    })}?planuj=1`}
                >
                    Zaplanuj pierwszą jazdę
                </Link>
            </Button>
        );
    }

    if (!item.instructor) {
        return (
            <Button asChild variant="outline" size="sm">
                <Link href={cardHref}>Wybierz instruktora</Link>
            </Button>
        );
    }

    // One of these renders per inbox row, so the id carries the course: a shared
    // name would point every confirm button at the first form on the list and
    // seat an instructor on somebody else's course. The form stays outside the
    // dialog so `useActionState` survives the close.
    const formId = `inbox-assign-instructor-${item.subjectUuid}`;

    return (
        <div className="flex flex-wrap gap-2">
            <form id={formId} action={formAction}>
                <input type="hidden" name="schoolSlug" value={schoolSlug} />
                <input
                    type="hidden"
                    name="courseUuid"
                    value={item.subjectUuid}
                />
                <input
                    type="hidden"
                    name="instructorUuid"
                    value={item.instructor.uuid}
                />
            </form>
            <AlertDialog>
                <AlertDialogTrigger asChild>
                    <Button
                        type="button"
                        size="sm"
                        icon={UserRoundPlus}
                        loading={pending}
                    >
                        Przypisz {item.instructor.name}
                    </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>
                            Przypisać {item.instructor.name}?
                        </AlertDialogTitle>
                        <AlertDialogDescription>
                            To instruktor wskazany przez kursanta. Kursant
                            zobaczy przypisanie i dostanie powiadomienie, a
                            pozycja zniknie ze skrzynki.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Anuluj</AlertDialogCancel>
                        <AlertDialogAction type="submit" form={formId}>
                            Przypisz instruktora
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
            <Button asChild variant="outline" size="sm">
                <Link href={cardHref}>Wybierz innego</Link>
            </Button>
        </div>
    );
};
