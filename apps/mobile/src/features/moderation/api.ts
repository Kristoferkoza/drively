import { apiFetch } from '@/lib/api/client';

// Mirrors the backend's ContentReportReason (QA-STORE-005/D1): same four
// choices for a review and for a chat message, one shared queue on the
// backend side.
export const CONTENT_REPORT_REASONS = [
    'OFFENSIVE',
    'SPAM',
    'HARASSMENT',
    'OTHER',
] as const;

export type ContentReportReason = (typeof CONTENT_REPORT_REASONS)[number];

export const CONTENT_REPORT_REASON_LABELS: Record<ContentReportReason, string> =
    {
        OFFENSIVE: 'Obraźliwa treść',
        SPAM: 'Spam lub reklama',
        HARASSMENT: 'Nękanie',
        OTHER: 'Inny powód',
    };

function postReport(path: string, reason: ContentReportReason): Promise<void> {
    return apiFetch(path, {
        method: 'POST',
        body: { reason, note: '' },
    }).then(() => undefined);
}

export function reportSchoolReview(
    reviewUuid: string,
    reason: ContentReportReason,
): Promise<void> {
    return postReport(`/api/v1/schools/reviews/${reviewUuid}/report/`, reason);
}

export function reportCourseChatMessage(
    courseUuid: string,
    messageUuid: string,
    reason: ContentReportReason,
): Promise<void> {
    return postReport(
        `/api/v1/schools/my-courses/${courseUuid}/chat/messages/${messageUuid}/report/`,
        reason,
    );
}

export function reportSchoolChatMessage(
    schoolUuid: string,
    enrollmentUuid: string,
    messageUuid: string,
    reason: ContentReportReason,
): Promise<void> {
    return postReport(
        `/api/v1/schools/memberships/${schoolUuid}/students/${enrollmentUuid}/chat/messages/${messageUuid}/report/`,
        reason,
    );
}
