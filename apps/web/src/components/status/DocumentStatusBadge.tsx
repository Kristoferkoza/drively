import { Badge } from '@/components/ui/badge';

import type { CourseDocumentStatus } from '@/lib/course-readiness/schemas';
import {
    getDocumentStatusLabel,
    getDocumentStatusVariant,
} from '@/lib/status/documents';

interface DocumentStatusBadgeProps {
    status: CourseDocumentStatus;
}

export const DocumentStatusBadge = ({ status }: DocumentStatusBadgeProps) => (
    <Badge variant={getDocumentStatusVariant(status)}>
        {getDocumentStatusLabel(status)}
    </Badge>
);
