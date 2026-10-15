interface ExamSheetSignatureState {
    status: string;
    examinerAssigned: boolean;
    examinerSignedAt: Date | null;
    canSign: boolean;
}

interface ExamSheetSignatureAvailability {
    canSignAsExaminer: boolean;
    // A result is recorded but nobody is named as the examiner yet.
    needsExaminer: boolean;
}

// Mirrors the backend's order in `services/internal_exam_sheet.py`: a signature
// needs a recorded result and an assigned examiner, and it is the sheet's only signature.
export const getExamSheetSignatureAvailability = ({
    status,
    examinerAssigned,
    examinerSignedAt,
    canSign,
}: ExamSheetSignatureState): ExamSheetSignatureAvailability => {
    const hasResult = status === 'PASSED' || status === 'FAILED';

    const awaitsExaminer = canSign && hasResult && !examinerSignedAt;

    return {
        canSignAsExaminer: awaitsExaminer && examinerAssigned,
        needsExaminer: awaitsExaminer && !examinerAssigned,
    };
};
