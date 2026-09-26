interface ExamSheetSignatureState {
    status: string;
    examinerAssigned: boolean;
    examinerSignedAt: Date | null;
    studentSignedAt: Date | null;
    canSign: boolean;
}

interface ExamSheetSignatureAvailability {
    canSignAsExaminer: boolean;
    canConfirmStudent: boolean;
    // A result is recorded but nobody is named as the examiner yet.
    needsExaminer: boolean;
}

// Mirrors the backend's order in `services/internal_exam_sheet.py`: a signature
// needs a recorded result and an assigned examiner, and the student confirms after the examiner.
export const getExamSheetSignatureAvailability = ({
    status,
    examinerAssigned,
    examinerSignedAt,
    studentSignedAt,
    canSign,
}: ExamSheetSignatureState): ExamSheetSignatureAvailability => {
    const hasResult = status === 'PASSED' || status === 'FAILED';

    const awaitsExaminer = canSign && hasResult && !examinerSignedAt;

    return {
        canSignAsExaminer: awaitsExaminer && examinerAssigned,
        canConfirmStudent:
            canSign && Boolean(examinerSignedAt) && !studentSignedAt,
        needsExaminer: awaitsExaminer && !examinerAssigned,
    };
};
