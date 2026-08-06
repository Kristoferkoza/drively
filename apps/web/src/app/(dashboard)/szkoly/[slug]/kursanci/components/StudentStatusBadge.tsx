import { Badge } from '@/components/ui/badge';

import {
    getStudentStatusLabel,
    getStudentStatusVariant,
} from '@/lib/status/students';

import type { SchoolStudent } from '../lib/schemas';

interface StudentStatusBadgeProps {
    status: SchoolStudent['status'];
}

export const StudentStatusBadge = ({ status }: StudentStatusBadgeProps) => (
    <Badge variant={getStudentStatusVariant(status)}>
        {getStudentStatusLabel(status)}
    </Badge>
);
