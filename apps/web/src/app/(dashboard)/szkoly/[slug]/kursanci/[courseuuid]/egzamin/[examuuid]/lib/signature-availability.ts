interface ExamSheetSignatureState {
    status: string;
    examinerSignedAt: Date | null;
    studentSignedAt: Date | null;
    canSign: boolean;
}

interface ExamSheetSignatureAvailability {
    canSignAsExaminer: boolean;
    canConfirmStudent: boolean;
}

// Mirrors the backend's order in `services/internal_exam_sheet.py`: a signature
// needs a recorded result first, and the student confirms after the examiner.
export const getExamSheetSignatureAvailability = ({
    status,
    examinerSignedAt,
    studentSignedAt,
    canSign,
}: ExamSheetSignatureState): ExamSheetSignatureAvailability => {
    const hasResult = status === 'PASSED' || status === 'FAILED';

    return {
        canSignAsExaminer: canSign && hasResult && !examinerSignedAt,
        canConfirmStudent:
            canSign && Boolean(examinerSignedAt) && !studentSignedAt,
    };
};
