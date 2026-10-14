'use client';

import { CheckCircle2, LockKeyhole, UserCheck } from 'lucide-react';

import { ConfirmActionButton } from '@/components/ConfirmActionButton';
import { Badge } from '@/components/ui/badge';

import {
    type LessonDocumentationPermissions,
    type LessonOfficialEntry,
} from '@/lib/lesson/schemas/documentation';

import { getOfficialEntrySignatureHint } from './lesson-documentation-formatters';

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
    const canSignInstructor =
        permissions.canSignOfficialEntry && !isLocked && !instructorSigned;
    const canConfirmStudent =
        permissions.canConfirmStudentSignature &&
        !isLocked &&
        instructorSigned &&
        !studentSigned;
    const canLock =
        permissions.canLockOfficialEntry &&
        instructorSigned &&
        studentSigned &&
        !isLocked;

    // The office signs nothing for the instructor, yet follows the card to its paper signature and lock.
    const followsCard = permissions.canConfirmStudentSignature;

    if (
        !canSignInstructor &&
        !canConfirmStudent &&
        !canLock &&
        !isLocked &&
        !followsCard
    ) {
        return null;
    }

    return (
        // Three buttons and the badges that say why they are offered: a heading
        // over them would be a label for something already labelled.
        <div
            className="bg-card rounded-md border p-3"
            aria-label="Podpisy i blokada"
        >
            <div>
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
                            {isLocked && (
                                <Badge variant="success" icon={LockKeyhole}>
                                    Wpis zablokowany
                                </Badge>
                            )}
                        </div>
                        <p className="text-muted-foreground text-xs">
                            {getOfficialEntrySignatureHint({
                                instructorSigned,
                                studentSigned,
                                locked: isLocked,
                                canSign: permissions.canSignOfficialEntry,
                            })}
                        </p>
                    </div>

                    <div className="flex flex-col gap-2 sm:flex-row">
                        {canSignInstructor && (
                            <ConfirmActionButton
                                title="Podpisać wpis jako instruktor?"
                                description="Potwierdzasz, że dane we wpisie oficjalnym są kompletne i zgodne z przeprowadzoną lekcją. Po podpisie wpis jest zamknięty i każda zmiana wymaga zgłoszenia korekty."
                                confirmLabel="Podpisz jako instruktor"
                                icon={CheckCircle2}
                                pending={pending}
                                onConfirm={onInstructorSign}
                            />
                        )}
                        {canConfirmStudent && (
                            <ConfirmActionButton
                                title="Odnotować podpis papierowy kursanta?"
                                description="Odnotowujesz podpis, który kursant złożył na papierze. Podpis w systemie kursant składa sam, w swoim panelu kursu, i tamta ścieżka jest domyślna."
                                confirmLabel="Odnotuj podpis papierowy"
                                icon={UserCheck}
                                pending={pending}
                                onConfirm={onStudentSign}
                            />
                        )}
                        {canLock && (
                            <ConfirmActionButton
                                title="Zablokować wpis oficjalny?"
                                description="Po zablokowaniu wpisu dalsze zmiany będą wymagały osobnego procesu korekty. Upewnij się, że podpis instruktora i kursanta są poprawne."
                                confirmLabel="Zablokuj wpis"
                                variant="destructive"
                                icon={LockKeyhole}
                                pending={pending}
                                onConfirm={onLock}
                            />
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};
