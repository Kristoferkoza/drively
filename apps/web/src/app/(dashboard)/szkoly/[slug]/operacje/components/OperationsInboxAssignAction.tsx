'use client';

import { useActionState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

import { CalendarPlus, UserRoundPlus } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';

import { useFormStateToast } from '@/hooks/useFormStateToast';
import { schoolRoutes } from '@/lib/routes';
import type { FormState } from '@/types/formState';

import { updateStudentInstructor } from '../../kursanci/lib/actions';
import type { OperationsInboxItem } from '../lib/operationsInboxSchemas';

const INITIAL_STATE: FormState = { success: false };

/**
 * Assign the instructor a waiting student already asked for (L26-OPS-03).
 *
 * The quick action is one click, not a picker: the row already names the
 * preferred instructor, and re-asking the front desk to choose someone the
 * student has chosen is the step worth removing. Anything else — a different
 * instructor, a proposal, a note — is a decision, and decisions belong on the
 * student's card, which the second button opens.
 */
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

    // Scheduling a lesson is a date, a vehicle and an instructor — not a
    // single click. The quick action opens the planning dialog directly
    // instead of pretending the decision can be made for the office.
    if (item.eventType === 'STUDENT_WITHOUT_FIRST_LESSON') {
        return (
            <Button asChild size="sm">
                <Link
                    href={`${schoolRoutes.studentTab.format({
                        schoolSlug,
                        courseUuid: item.subjectUuid,
                        tab: 'lekcje',
                    })}?planuj=1`}
                >
                    <CalendarPlus className="size-4" aria-hidden="true" />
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

    return (
        <div className="flex flex-wrap gap-2">
            <form action={formAction}>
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
                <Button type="submit" size="sm" disabled={pending}>
                    {pending ? (
                        <Spinner />
                    ) : (
                        <UserRoundPlus className="size-4" aria-hidden="true" />
                    )}
                    Przypisz {item.instructor.name}
                </Button>
            </form>
            <Button asChild variant="outline" size="sm">
                <Link href={cardHref}>Wybierz innego</Link>
            </Button>
        </div>
    );
};
