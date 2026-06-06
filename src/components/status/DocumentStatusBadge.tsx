import { StatusBadge } from '@/components/entity';

import type { CourseDocumentStatus } from '@/lib/course-readiness/schemas';
import {
    getDocumentStatusLabel,
    getDocumentStatusVariant,
} from '@/lib/status/documents';

interface DocumentStatusBadgeProps {
    status: CourseDocumentStatus;
    showIcon?: boolean;
}

export const DocumentStatusBadge = ({
    status,
    showIcon = false,
}: DocumentStatusBadgeProps) => (
    <StatusBadge
        label={getDocumentStatusLabel(status)}
        variant={getDocumentStatusVariant(status)}
        showIcon={showIcon}
    />
);
