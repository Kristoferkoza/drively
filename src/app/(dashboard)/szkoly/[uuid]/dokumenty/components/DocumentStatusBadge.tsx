import { Badge } from '@/components/ui/badge';
import type { CourseDocumentStatus } from '@/lib/course-readiness/schemas';

import { getDocumentStatusLabel, getDocumentStatusVariant } from '../lib/constants';

interface DocumentStatusBadgeProps {
    status: CourseDocumentStatus;
}

export const DocumentStatusBadge = ({ status }: DocumentStatusBadgeProps) => (
    <Badge variant={getDocumentStatusVariant(status)} showIcon={false}>
        {getDocumentStatusLabel(status)}
    </Badge>
);
