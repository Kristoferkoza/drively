'use client';

import { useTransition } from 'react';
import { useRouter } from 'next/navigation';

import { CheckCircle2, UserCheck } from 'lucide-react';
import { toast } from 'sonner';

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

import type { FormState } from '@/types/formState';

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
    examinerSignedAt: Date | null;
    studentSignedAt: Date | null;
    canSign: boolean;
}

const SignConfirmButton = ({
    title,
    description,
    confirmLabel,
    icon: Icon,
    pending,
    onConfirm,
}: {
    title: string;
    description: string;
    confirmLabel: string;
    icon: typeof CheckCircle2;
    pending: boolean;
    onConfirm: () => void;
}) => (
    <AlertDialog>
        <AlertDialogTrigger asChild>
            <Button
                type="button"
                variant="outline"
                size="sm"
                icon={Icon}
                loading={pending}
            >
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

/**
 * The sheet's own signature step (L26-EGZ-02, QA-WEB-062): both signatures
 * are recorded by a staff member confirming them in person, one action each,
 * in order (examiner first, student after). `data-exam-sheet-print-chrome`
 * hides this block in the printed document, same as the page's other chrome.
 */
export const ExamSheetSignatureActions = ({
    schoolSlug,
    courseUuid,
    examUuid,
    status,
    examinerSignedAt,
    studentSignedAt,
    canSign,
}: ExamSheetSignatureActionsProps) => {
    const router = useRouter();
    const [pending, startTransition] = useTransition();

    const { canSignAsExaminer, canConfirmStudent } =
        getExamSheetSignatureAvailability({
            status,
            examinerSignedAt,
            studentSignedAt,
            canSign,
        });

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
                <SignConfirmButton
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
                <SignConfirmButton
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
