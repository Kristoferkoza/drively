import { Badge } from '@/components/ui/badge';
import {
    getCompactLessonStatusLabel,
    getLessonStatusVariant,
} from '@/lib/status/lessons';

import type { WorkLessonStatus } from '@/lib/lesson/schemas';

export const LessonStatusBadge = ({ status }: { status: WorkLessonStatus }) => {
    if (status === 'scheduled') {
        return null;
    }

    return (
        <Badge variant={getLessonStatusVariant(status)}>
            {getCompactLessonStatusLabel(status)}
        </Badge>
    );
};
