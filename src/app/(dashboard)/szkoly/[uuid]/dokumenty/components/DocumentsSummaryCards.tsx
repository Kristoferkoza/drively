import type { ComponentType } from 'react';

import { AlertTriangle, CheckCircle2, FileText, RefreshCw } from 'lucide-react';

import { Card, CardContent } from '@/components/ui/card';

import type { SchoolCourseDocumentListResponse } from '../lib/schemas';

interface DocumentsSummaryCardsProps {
    documents: SchoolCourseDocumentListResponse;
}

const SummaryCard = ({
    icon: Icon,
    label,
    value,
}: {
    icon: ComponentType<{ className?: string }>;
    label: string;
    value: number;
}) => (
    <Card>
        <CardContent className="flex items-center gap-3 p-4">
            <div className="bg-muted flex size-10 items-center justify-center rounded-full">
                <Icon className="size-5" aria-hidden="true" />
            </div>
            <div>
                <p className="text-muted-foreground text-xs">{label}</p>
                <p className="text-xl font-bold tabular-nums">{value}</p>
            </div>
        </CardContent>
    </Card>
);

export const DocumentsSummaryCards = ({ documents }: DocumentsSummaryCardsProps) => (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard icon={FileText} label="Dokumenty" value={documents.totalCount} />
        <SummaryCard icon={AlertTriangle} label="Braki" value={documents.missingCount} />
        <SummaryCard
            icon={RefreshCw}
            label="Do poprawy"
            value={documents.needsCorrectionCount}
        />
        <SummaryCard
            icon={CheckCircle2}
            label="Zaakceptowane"
            value={documents.acceptedCount}
        />
    </div>
);
