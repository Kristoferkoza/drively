import type { LessonDocumentationExportPayload } from '@/lib/lesson/schemas/documentation';

import { LessonDocumentationPrintDocument } from './LessonDocumentationPrintDocument';
import { LESSON_DOCUMENTATION_PRINT_STYLES } from './lesson-documentation-print-styles';

export const LessonDocumentationPrintView = ({
    payload,
}: {
    payload: LessonDocumentationExportPayload | null;
}) => {
    if (!payload) return null;

    return (
        <>
            <style>{LESSON_DOCUMENTATION_PRINT_STYLES}</style>
            <LessonDocumentationPrintDocument
                payload={payload}
                className="hidden"
                hiddenFromAssistiveTech
            />
        </>
    );
};
