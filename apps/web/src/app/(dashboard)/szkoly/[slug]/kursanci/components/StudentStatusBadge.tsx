import { Badge } from '@/components/ui/badge';

import {
    getCourseStatusLabel,
    getCourseStatusVariant,
} from '@/lib/status/courses';

import type { SchoolStudent } from '../lib/schemas';

interface StudentStatusBadgeProps {
    status: SchoolStudent['status'];
}

export const StudentStatusBadge = ({ status }: StudentStatusBadgeProps) => (
    <Badge variant={getCourseStatusVariant(status)}>
        {getCourseStatusLabel(status)}
    </Badge>
);
