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

/**
 * Which of the sheet's two signature actions to offer (L26-EGZ-02).
 *
 * Mirrors the backend's own order (`sign_exam_sheet_as_examiner` /
 * `sign_exam_sheet_as_student` in `services/internal_exam_sheet.py`): a
 * signature needs a recorded result first, and the student only confirms
 * after the examiner has. Kept as a pure function so the decision is
 * testable without rendering the confirm dialogs around it.
 */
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
