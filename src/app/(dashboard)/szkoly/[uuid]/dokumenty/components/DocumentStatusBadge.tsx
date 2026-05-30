import { StatusBadge } from '@/components/entity';

import type { CourseDocumentStatus } from '@/lib/course-readiness/schemas';
import {
    getDocumentStatusLabel,
    getDocumentStatusVariant,
} from '@/lib/status/documents';

interface DocumentStatusBadgeProps {
    status: CourseDocumentStatus;
}

export const DocumentStatusBadge = ({ status }: DocumentStatusBadgeProps) => (
    <StatusBadge
        label={getDocumentStatusLabel(status)}
        variant={getDocumentStatusVariant(status)}
        showIcon={false}
    />
);
