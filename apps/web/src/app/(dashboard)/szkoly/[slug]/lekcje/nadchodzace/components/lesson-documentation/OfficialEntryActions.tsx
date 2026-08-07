'use client';

import { CheckCircle2, LockKeyhole, UserCheck } from 'lucide-react';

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
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';

import {
    type LessonDocumentationPermissions,
    type LessonOfficialEntry,
} from '@/lib/lesson/documentation-schemas';

import { Section } from './lesson-documentation-fields';

const ActionConfirmButton = ({
    title,
    description,
    confirmLabel,
    icon: Icon,
    disabled,
    pending,
    onConfirm,
}: {
    title: string;
    description: string;
    confirmLabel: string;
    icon: typeof CheckCircle2;
    disabled?: boolean;
    pending?: boolean;
    onConfirm: () => void;
}) => (
    <AlertDialog>
        <AlertDialogTrigger asChild>
            <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={disabled}
            >
                {pending ? (
                    <Spinner />
                ) : (
                    <Icon className="size-4" aria-hidden="true" />
                )}
                {confirmLabel}
            </Button>
        </AlertDialogTrigger>
        <AlertDialogContent>
            <AlertDialogHeader>
                <AlertDialogTitle>{title}</AlertDialogTitle>
                <AlertDialogDescription className="text-muted-foreground text-sm">
                    {description}
                </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
                <AlertDialogCancel>Anuluj</AlertDialogCancel>
                <AlertDialogAction onClick={onConfirm}>
                    {confirmLabel}
                </AlertDialogAction>
            </AlertDialogFooter>
        </AlertDialogContent>
    </AlertDialog>
);

export const OfficialEntryActions = ({
    entry,
    permissions,
    pending,
    onInstructorSign,
    onStudentSign,
    onLock,
}: {
    entry: LessonOfficialEntry | null;
    permissions: LessonDocumentationPermissions;
    pending: boolean;
    onInstructorSign: () => void;
    onStudentSign: () => void;
    onLock: () => void;
}) => {
    if (!entry) return null;

    const isLocked = Boolean(entry.lockedAt) || entry.status === 'locked';
    const instructorSigned = Boolean(entry.instructorSignedAt);
    const studentSigned = Boolean(entry.studentSignedAt);
    const canSign = permissions.canSignOfficialEntry && !isLocked;
    const canSignInstructor = canSign && !instructorSigned;
    const canConfirmStudent = canSign && instructorSigned && !studentSigned;
    const canLock =
        permissions.canLockOfficialEntry &&
        instructorSigned &&
        studentSigned &&
        !isLocked;

    if (!canSignInstructor && !canConfirmStudent && !canLock && !isLocked) {
        return null;
    }

    return (
        <Section
            title="Akcje wpisu oficjalnego"
            description={[
                'Podpisy i blokada dotyczą formalnej dokumentacji lekcji.',
                'Po blokadzie zwykła edycja wpisu nie będzie możliwa.',
            ].join(' ')}
        >
            <div className="bg-card rounded-md border p-3">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="space-y-2 text-sm">
                        <div className="flex flex-wrap gap-2">
                            <Badge
                                variant={
                                    instructorSigned ? 'success' : 'pending'
                                }
                            >
                                Instruktor:{' '}
                                {instructorSigned ? 'podpisano' : 'oczekuje'}
                            </Badge>
                            <Badge
                                variant={studentSigned ? 'success' : 'pending'}
                            >
                                Kursant:{' '}
                                {studentSigned ? 'podpisano' : 'oczekuje'}
                            </Badge>
                            {isLocked ? (
                                <Badge variant="success" icon={LockKeyhole}>
                                    Wpis zablokowany
                                </Badge>
                            ) : null}
                        </div>
                        <p className="text-muted-foreground text-xs">
                            Najpierw podpisz wpis jako instruktor, następnie
                            potwierdź podpis kursanta i zablokuj dokumentację.
                        </p>
                    </div>

                    <div className="flex flex-col gap-2 sm:flex-row">
                        {canSignInstructor ? (
                            <ActionConfirmButton
                                title="Podpisać wpis jako instruktor?"
                                description="Potwierdzasz, że dane we wpisie oficjalnym są kompletne i zgodne z przeprowadzoną lekcją. Po podpisie wpis jest zamknięty i każda zmiana wymaga zgłoszenia korekty."
                                confirmLabel="Podpisz jako instruktor"
                                icon={CheckCircle2}
                                disabled={pending}
                                pending={pending}
                                onConfirm={onInstructorSign}
                            />
                        ) : null}
                        {canConfirmStudent ? (
                            <ActionConfirmButton
                                title="Potwierdzić podpis kursanta?"
                                description="Użyj tej akcji po uzyskaniu potwierdzenia kursanta, np. podpisu papierowego. Ta akcja nie zastępuje przyszłego samodzielnego podpisu kursanta w portalu."
                                confirmLabel="Potwierdź podpis kursanta"
                                icon={UserCheck}
                                disabled={pending}
                                pending={pending}
                                onConfirm={onStudentSign}
                            />
                        ) : null}
                        {canLock ? (
                            <ActionConfirmButton
                                title="Zablokować wpis oficjalny?"
                                description="Po zablokowaniu wpisu dalsze zmiany będą wymagały osobnego procesu korekty. Upewnij się, że podpis instruktora i kursanta są poprawne."
                                confirmLabel="Zablokuj wpis"
                                icon={LockKeyhole}
                                disabled={pending}
                                pending={pending}
                                onConfirm={onLock}
                            />
                        ) : null}
                    </div>
                </div>
            </div>
        </Section>
    );
};
