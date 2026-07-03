'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

import { CalendarClock, Info, XCircle } from 'lucide-react';

import { TextareaFormField } from '@/components/form-fields';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import { Form } from '@/components/ui/form';
import { Spinner } from '@/components/ui/spinner';

import { useFormStateToast } from '@/hooks/useFormStateToast';
import { useHookFormActionState } from '@/hooks/useHookFormActionState';

import { cancelMyCourseLessonAction } from '../lib/actions';
import { cancelMyCourseLessonSchema } from '../lib/schemas';
import {
    canStudentModifyLesson,
    formatStudentLessonPolicyLine,
} from './student-lesson-policy';

export const RESCHEDULE_QUERY_PARAM = 'przeloz';

interface StudentLessonActionsProps {
    courseUuid: string;
    lessonUuid: string;
    startsAt: Date;
    policyHours: number;
    onReschedule: () => void;
}

/**
 * Akcje kursanta dla wlasnej zaplanowanej jazdy w drawerze kalendarza.
 *
 * Widocznosc akcji odzwierciedla okno polityki szkoly; backend waliduje
 * autorytatywnie te same reguly, wiec helper i serwis musza byc zgodne.
 */
export const StudentLessonActions = ({
    courseUuid,
    lessonUuid,
    startsAt,
    policyHours,
    onReschedule,
}: StudentLessonActionsProps) => {
    const router = useRouter();
    const [cancelOpen, setCancelOpen] = useState(false);
    const { form, formRef, handleSubmit, state, pending } =
        useHookFormActionState({
            action: cancelMyCourseLessonAction,
            schema: cancelMyCourseLessonSchema,
            defaultFormValues: {
                courseUuid,
                lessonUuid,
                reason: '',
            },
        });

    useFormStateToast(state, {
        onSuccess: () => {
            form.reset({ courseUuid, lessonUuid, reason: '' });
            setCancelOpen(false);
            router.refresh();
        },
    });

    if (!canStudentModifyLesson(startsAt, policyHours)) {
        return (
            <div className="bg-muted/50 text-muted-foreground flex gap-3 rounded-md p-3 text-sm">
                <Info
                    className="text-primary mt-0.5 size-4 shrink-0"
                    aria-hidden="true"
                />
                <p>
                    Zmiany tego terminu nie są już możliwe (wymagane
                    wyprzedzenie {policyHours} h). Skontaktuj się ze szkołą.
                </p>
            </div>
        );
    }

    return (
        <div className="space-y-3">
            <p className="text-muted-foreground text-sm">
                {formatStudentLessonPolicyLine(policyHours)}
            </p>
            <div className="flex flex-col gap-2">
                <Button type="button" onClick={onReschedule}>
                    <CalendarClock className="size-4" aria-hidden="true" />
                    Przełóż termin
                </Button>

                <Dialog open={cancelOpen} onOpenChange={setCancelOpen}>
                    <DialogTrigger asChild>
                        <Button type="button" variant="destructive">
                            <XCircle className="size-4" aria-hidden="true" />
                            Odwołaj jazdę
                        </Button>
                    </DialogTrigger>
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>Odwołaj jazdę</DialogTitle>
                            <DialogDescription>
                                Zwolniony termin wróci do puli wolnych slotów
                                instruktora. Możesz podać powód - szkoła zobaczy
                                go w powiadomieniu.
                            </DialogDescription>
                        </DialogHeader>

                        <Form {...form}>
                            <form
                                ref={formRef}
                                onSubmit={handleSubmit}
                                className="space-y-4"
                                noValidate
                            >
                                <input
                                    type="hidden"
                                    value={courseUuid}
                                    {...form.register('courseUuid')}
                                />
                                <input
                                    type="hidden"
                                    value={lessonUuid}
                                    {...form.register('lessonUuid')}
                                />

                                <TextareaFormField
                                    control={form.control}
                                    name="reason"
                                    label="Powód (opcjonalnie)"
                                    maxLength={255}
                                    placeholder="np. Choroba, nie dam rady dojechać."
                                />

                                <DialogFooter>
                                    <Button
                                        type="submit"
                                        variant="destructive"
                                        disabled={pending}
                                    >
                                        {pending && <Spinner />}
                                        Odwołaj jazdę
                                    </Button>
                                </DialogFooter>
                            </form>
                        </Form>
                    </DialogContent>
                </Dialog>
            </div>
        </div>
    );
};
