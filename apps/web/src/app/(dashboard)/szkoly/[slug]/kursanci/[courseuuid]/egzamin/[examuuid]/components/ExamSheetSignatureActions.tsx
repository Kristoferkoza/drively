'use client';

import { useTransition } from 'react';
import { useRouter } from 'next/navigation';

import { CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner';

import { ConfirmActionButton } from '@/components/ConfirmActionButton';

import { signInternalExamSheetAsExaminer } from '../lib/actions';
import { getExamSheetSignatureAvailability } from '../lib/signature-availability';

interface ExamSheetSignatureActionsProps {
    schoolSlug: string;
    courseUuid: string;
    examUuid: string;
    status: string;
    examinerAssigned: boolean;
    examinerSignedAt: Date | null;
    canSign: boolean;
}

/** The examiner's signature, confirmed in person by staff once the result is recorded. */
export const ExamSheetSignatureActions = ({
    schoolSlug,
    courseUuid,
    examUuid,
    status,
    examinerAssigned,
    examinerSignedAt,
    canSign,
}: ExamSheetSignatureActionsProps) => {
    const router = useRouter();
    const [pending, startTransition] = useTransition();

    const { canSignAsExaminer, needsExaminer } =
        getExamSheetSignatureAvailability({
            status,
            examinerAssigned,
            examinerSignedAt,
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

    if (!canSignAsExaminer) return null;

    const sign = () => {
        startTransition(async () => {
            const state = await signInternalExamSheetAsExaminer({
                schoolSlug,
                courseUuid,
                examUuid,
            });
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
            <ConfirmActionButton
                title="Podpisać arkusz jako egzaminator?"
                description="Potwierdzasz, że zakres i wynik na arkuszu są zgodne z przeprowadzonym egzaminem."
                confirmLabel="Podpisz jako egzaminator"
                icon={CheckCircle2}
                pending={pending}
                onConfirm={sign}
            />
        </div>
    );
};
