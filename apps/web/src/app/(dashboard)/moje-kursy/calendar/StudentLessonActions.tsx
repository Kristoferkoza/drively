'use client';

import { useId, useState } from 'react';

import { CalendarClock, Info, TriangleAlert, XCircle } from 'lucide-react';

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
import { SheetClose } from '@/components/ui/sheet';
import { Spinner } from '@/components/ui/spinner';
import { Textarea } from '@/components/ui/textarea';

import type { StudentLessonCancellationCost } from './student-calendar-schemas';

interface StudentLessonActionsProps {
    courseUuid: string;
    lessonUuid: string;
    canReschedule: boolean;
    canCancel: boolean;
    cancellationCost: StudentLessonCancellationCost;
    policyHours: number;
    onReschedule: () => void;
    cancelFormAction: (formData: FormData) => void;
    cancelPending: boolean;
}

const formatPolicyLine = (policyHours: number): string =>
    policyHours === 0
        ? 'Możesz odwołać lub przełożyć jazdę do jej startu.'
        : `Możesz odwołać lub przełożyć jazdę najpóźniej ${policyHours} godz. przed startem.`;

// The backend decides the state on the event: before the window cancel and reschedule,
// inside it cancel only (hours forfeited), after the start nothing. The cancel action
// state lives in the parent, which revalidation does not unmount.
export const StudentLessonActions = ({
    courseUuid,
    lessonUuid,
    canReschedule,
    canCancel,
    cancellationCost,
    policyHours,
    onReschedule,
    cancelFormAction,
    cancelPending,
}: StudentLessonActionsProps) => {
    const [cancelOpen, setCancelOpen] = useState(false);
    const reasonFieldId = useId();

    if (!canCancel) {
        return (
            <div className="bg-muted/50 text-muted-foreground flex gap-3 rounded-md p-3 text-sm">
                <Info
                    className="text-primary-text mt-0.5 size-4 shrink-0"
                    aria-hidden="true"
                />
                <p>
                    Ta jazda już się rozpoczęła - zmiany nie są możliwe.
                    Skontaktuj się ze szkołą.
                </p>
            </div>
        );
    }

    const isLateCancel = cancellationCost === 'hours_forfeited';

    return (
        <div className="space-y-3">
            {isLateCancel ? (
                <div className="bg-destructive/10 text-danger-text flex gap-3 rounded-md p-3 text-sm">
                    <TriangleAlert
                        className="mt-0.5 size-4 shrink-0"
                        aria-hidden="true"
                    />
                    <p>
                        Minęło wymagane wyprzedzenie {policyHours} godz., więc
                        przełożenie terminu nie jest już możliwe. Jazdę możesz
                        odwołać do jej startu, ale te godziny przepadną zgodnie
                        z polityką szkoły.
                    </p>
                </div>
            ) : (
                <p className="text-muted-foreground text-sm">
                    {formatPolicyLine(policyHours)}
                </p>
            )}
            <div className="flex flex-col gap-2">
                {canReschedule && (
                    // Closes the lesson sheet, so the reschedule bar and the free slots are in view.
                    <SheetClose asChild>
                        <Button
                            type="button"
                            icon={CalendarClock}
                            onClick={onReschedule}
                        >
                            Przełóż termin
                        </Button>
                    </SheetClose>
                )}

                <Dialog open={cancelOpen} onOpenChange={setCancelOpen}>
                    <DialogTrigger asChild>
                        <Button
                            type="button"
                            variant="destructive"
                            icon={XCircle}
                        >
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

                            {isLateCancel && (
                                <div className="bg-destructive/10 text-danger-text flex gap-3 rounded-md p-3 text-sm">
                                    <TriangleAlert
                                        className="mt-0.5 size-4 shrink-0"
                                        aria-hidden="true"
                                    />
                                    <p>
                                        Odwołujesz jazdę później niż{' '}
                                        {policyHours} godz. przed startem. Te
                                        godziny przepadną zgodnie z polityką
                                        szkoły.
                                    </p>
                                </div>
                            )}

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
                                    {isLateCancel
                                        ? 'Odwołaj mimo to'
                                        : 'Odwołaj jazdę'}
                                </Button>
                            </DialogFooter>
                        </form>
                    </DialogContent>
                </Dialog>
            </div>
        </div>
    );
};
