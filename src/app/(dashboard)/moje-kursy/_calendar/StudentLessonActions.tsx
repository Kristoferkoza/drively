'use client';

import { useId, useState } from 'react';

import { CalendarClock, Info, XCircle } from 'lucide-react';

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
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { Textarea } from '@/components/ui/textarea';

import {
    canStudentModifyLesson,
    formatStudentLessonPolicyLine,
} from './student-lesson-policy';

interface StudentLessonActionsProps {
    courseUuid: string;
    lessonUuid: string;
    startsAt: Date;
    policyHours: number;
    onReschedule: () => void;
    cancelFormAction: (formData: FormData) => void;
    cancelPending: boolean;
}

/**
 * Akcje kursanta dla wlasnej zaplanowanej jazdy w drawerze kalendarza.
 *
 * Widocznosc akcji odzwierciedla okno polityki szkoly; backend waliduje
 * autorytatywnie te same reguly, wiec helper i serwis musza byc zgodne.
 *
 * Stan akcji odwolania (useActionState + toast) zyje w StudentCourseCalendar:
 * po udanym odwolaniu rewalidacja usuwa jazde z kalendarza i drawer sie
 * odmontowuje, wiec wynik akcji trzymany tutaj przepadlby bez toastu.
 */
export const StudentLessonActions = ({
    courseUuid,
    lessonUuid,
    startsAt,
    policyHours,
    onReschedule,
    cancelFormAction,
    cancelPending,
}: StudentLessonActionsProps) => {
    const [cancelOpen, setCancelOpen] = useState(false);
    const reasonFieldId = useId();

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

                        <form action={cancelFormAction} className="space-y-4">
                            <input
                                type="hidden"
                                name="courseUuid"
                                value={courseUuid}
                            />
                            <input
                                type="hidden"
                                name="lessonUuid"
                                value={lessonUuid}
                            />

                            <div className="space-y-2">
                                <Label htmlFor={reasonFieldId}>
                                    Powód (opcjonalnie)
                                </Label>
                                <Textarea
                                    id={reasonFieldId}
                                    name="reason"
                                    maxLength={255}
                                    placeholder="np. Choroba, nie dam rady dojechać."
                                />
                            </div>

                            <DialogFooter>
                                <Button
                                    type="submit"
                                    variant="destructive"
                                    disabled={cancelPending}
                                >
                                    {cancelPending && <Spinner />}
                                    Odwołaj jazdę
                                </Button>
                            </DialogFooter>
                        </form>
                    </DialogContent>
                </Dialog>
            </div>
        </div>
    );
};
