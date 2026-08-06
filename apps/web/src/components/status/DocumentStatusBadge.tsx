import { Badge } from '@/components/ui/badge';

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
    <Badge variant={getDocumentStatusVariant(status)} showIcon={showIcon}>
        {getDocumentStatusLabel(status)}
    </Badge>
);
