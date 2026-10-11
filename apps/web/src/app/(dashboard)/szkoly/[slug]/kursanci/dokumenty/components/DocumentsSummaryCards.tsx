import {
    AlertTriangle,
    CheckCircle2,
    FileSearch,
    RefreshCw,
} from 'lucide-react';

import { EntitySummaryCards } from '@/components/entity';

import { appendQueryString, schoolRoutes } from '@/lib/routes';

import type { DocumentStateParam } from '../lib/document-states';
import type { SchoolCourseDocumentListResponse } from '../lib/schemas';

interface DocumentsSummaryCardsProps {
    documents: SchoolCourseDocumentListResponse;
    schoolSlug: string;
    /** The state the list is filtered to, so its tile reads as selected and clears it. */
    activeState: string;
}

// One tile per read state, so they add up to every document; the office's own
// work, the delivered ones waiting for a check, comes first.
export const DocumentsSummaryCards = ({
    documents,
    schoolSlug,
    activeState,
}: DocumentsSummaryCardsProps) => {
    const base = schoolRoutes.documents.format({ schoolSlug });
    const tile = (state: DocumentStateParam) => ({
        href:
            activeState === state
                ? base
                : appendQueryString(base, `stan=${state}`),
        current: activeState === state,
    });

    return (
        <EntitySummaryCards
            items={[
                {
                    icon: FileSearch,
                    label: 'Do weryfikacji',
                    value: documents.toReviewCount,
                    ...tile('do-weryfikacji'),
                },
                {
                    icon: AlertTriangle,
                    label: 'Braki',
                    value: documents.missingCount,
                    ...tile('braki'),
                },
                {
                    icon: RefreshCw,
                    label: 'Do poprawy',
                    value: documents.needsCorrectionCount,
                    ...tile('do-poprawy'),
                },
                {
                    icon: CheckCircle2,
                    label: 'Zaakceptowane',
                    value: documents.acceptedCount,
                    ...tile('zaakceptowane'),
                },
            ]}
        />
    );
};
