'use client';

import { useTransition } from 'react';
import { useRouter } from 'next/navigation';

import { CheckCircle2, UserCheck } from 'lucide-react';
import { toast } from 'sonner';

import { ConfirmActionButton } from '@/components/ConfirmActionButton';

import type { FormState } from '@/types/form-state';

import {
    confirmInternalExamSheetStudentSignature,
    signInternalExamSheetAsExaminer,
} from '../lib/actions';
import { getExamSheetSignatureAvailability } from '../lib/signature-availability';

interface ExamSheetSignatureActionsProps {
    schoolSlug: string;
    courseUuid: string;
    examUuid: string;
    status: string;
    examinerAssigned: boolean;
    examinerSignedAt: Date | null;
    studentSignedAt: Date | null;
    canSign: boolean;
}

/** Both signatures are confirmed in person by staff, one action each, examiner first. */
export const ExamSheetSignatureActions = ({
    schoolSlug,
    courseUuid,
    examUuid,
    status,
    examinerAssigned,
    examinerSignedAt,
    studentSignedAt,
    canSign,
}: ExamSheetSignatureActionsProps) => {
    const router = useRouter();
    const [pending, startTransition] = useTransition();

    const { canSignAsExaminer, canConfirmStudent, needsExaminer } =
        getExamSheetSignatureAvailability({
            status,
            examinerAssigned,
            examinerSignedAt,
            studentSignedAt,
            canSign,
        });

    if (needsExaminer) {
        return (
            <p
                data-exam-sheet-print-chrome
                className="text-muted-foreground pt-2 text-sm"
            >
                Arkusz podpisuje egzaminator przypisany do egzaminu. Przypisz go
                w edycji egzaminu, a potem wróć tu po podpis.
            </p>
        );
    }

    if (!canSignAsExaminer && !canConfirmStudent) return null;

    const runSignature = (mutate: () => Promise<FormState>) => {
        startTransition(async () => {
            const state = await mutate();
            if (state.success) {
                toast.success(state.message);
                router.refresh();
                return;
            }
            toast.error(state.message);
        });
    };

    return (
        <div data-exam-sheet-print-chrome className="flex flex-wrap gap-2 pt-2">
            {canSignAsExaminer && (
                <ConfirmActionButton
                    title="Podpisać arkusz jako egzaminator?"
                    description="Potwierdzasz, że zakres i wynik na arkuszu są zgodne z przeprowadzonym egzaminem. Po podpisie kursant może potwierdzić swój podpis."
                    confirmLabel="Podpisz jako egzaminator"
                    icon={CheckCircle2}
                    pending={pending}
                    onConfirm={() =>
                        runSignature(() =>
                            signInternalExamSheetAsExaminer({
                                schoolSlug,
                                courseUuid,
                                examUuid,
                            }),
                        )
                    }
                />
            )}
            {canConfirmStudent && (
                <ConfirmActionButton
                    title="Potwierdzić podpis kursanta?"
                    description="Użyj tej akcji po uzyskaniu potwierdzenia kursanta, obecnego przy egzaminie, że zapoznał się z arkuszem."
                    confirmLabel="Potwierdź podpis kursanta"
                    icon={UserCheck}
                    pending={pending}
                    onConfirm={() =>
                        runSignature(() =>
                            confirmInternalExamSheetStudentSignature({
                                schoolSlug,
                                courseUuid,
                                examUuid,
                            }),
                        )
                    }
                />
            )}
        </div>
    );
};
