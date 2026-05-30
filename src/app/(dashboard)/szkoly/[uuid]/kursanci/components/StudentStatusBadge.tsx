import { StatusBadge } from '@/components/entity';

import {
    getStudentStatusLabel,
    getStudentStatusVariant,
} from '@/lib/status/students';

import type { SchoolStudent } from '../lib/schemas';

interface StudentStatusBadgeProps {
    status: SchoolStudent['status'];
}

export const StudentStatusBadge = ({ status }: StudentStatusBadgeProps) => (
    <StatusBadge
        label={getStudentStatusLabel(status)}
        variant={getStudentStatusVariant(status)}
    />
);
