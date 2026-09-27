'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';

import type { LessonOfficialEntry } from '@/lib/lesson/schemas/documentation';
import type {
    LessonEntryAmendmentCreatePayload,
    LessonEntryAmendmentListResponse,
    LessonEntryAmendmentResolutionPayload,
} from '@/lib/lesson/schemas/documentation-amendments';

import {
    approveLessonDocumentationAmendmentAction,
    rejectLessonDocumentationAmendmentAction,
    requestLessonDocumentationAmendmentAction,
} from '../../../lib/actions/documentation-amendments';
import { LessonDocumentationAmendmentsPanel } from './LessonDocumentationAmendmentsPanel';

// The page renders the list on the server; this island owns only the three
// mutations, and refreshes the route afterwards so the list that comes back is
// the server's, not one this component patched up itself.
export const LessonDocumentationAmendmentsSection = ({
    schoolSlug,
    lessonUuid,
    amendments,
    officialEntry,
    canRequest,
}: {
    schoolSlug: string;
    lessonUuid: string;
    amendments: LessonEntryAmendmentListResponse | null;
    officialEntry: LessonOfficialEntry | null;
    canRequest: boolean;
}) => {
    const router = useRouter();
    const [pending, startTransition] = useTransition();
    const [errorMessage, setErrorMessage] = useState('');

    // Every one of the three actions answers the same shape, so the caller only
    // needs the two fields it reads.
    const run = (
        action: () => Promise<{ success: boolean; message: string }>,
    ) => {
        setErrorMessage('');
        startTransition(async () => {
            const result = await action();

            if (result.success) {
                router.refresh();
                return;
            }

            setErrorMessage(result.message);
        });
    };

    return (
        <LessonDocumentationAmendmentsPanel
            amendments={amendments}
            officialEntry={officialEntry}
            canRequest={canRequest}
            pending={pending}
            submitting={pending}
            errorMessage={errorMessage}
            onSubmit={(payload: LessonEntryAmendmentCreatePayload) =>
                run(() =>
                    requestLessonDocumentationAmendmentAction({
                        schoolSlug,
                        lessonUuid,
                        payload,
                    }),
                )
            }
            onApprove={(
                amendmentUuid: string,
                payload: LessonEntryAmendmentResolutionPayload,
            ) =>
                run(() =>
                    approveLessonDocumentationAmendmentAction({
                        schoolSlug,
                        lessonUuid,
                        amendmentUuid,
                        payload,
                    }),
                )
            }
            onReject={(
                amendmentUuid: string,
                payload: LessonEntryAmendmentResolutionPayload,
            ) =>
                run(() =>
                    rejectLessonDocumentationAmendmentAction({
                        schoolSlug,
                        lessonUuid,
                        amendmentUuid,
                        payload,
                    }),
                )
            }
        />
    );
};
