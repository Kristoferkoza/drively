import { AlertTriangle, CheckCircle2, FileText, RefreshCw } from 'lucide-react';

import { EntitySummaryCards } from '@/components/entity';

import type { SchoolCourseDocumentListResponse } from '../lib/schemas';

interface DocumentsSummaryCardsProps {
    documents: SchoolCourseDocumentListResponse;
}

export const DocumentsSummaryCards = ({
    documents,
}: DocumentsSummaryCardsProps) => (
    <EntitySummaryCards
        items={[
            { icon: FileText, label: 'Dokumenty', value: documents.totalCount },
            {
                icon: AlertTriangle,
                label: 'Braki',
                value: documents.missingCount,
            },
            {
                icon: RefreshCw,
                label: 'Do poprawy',
                value: documents.needsCorrectionCount,
            },
            {
                icon: CheckCircle2,
                label: 'Zaakceptowane',
                value: documents.acceptedCount,
            },
        ]}
    />
);
