import { Badge } from '@/components/ui/badge';

import type { WorkLessonStatus } from '@/lib/lesson/schemas';
import {
    getCompactLessonStatusLabel,
    getLessonStatusVariant,
} from '@/lib/status/lessons';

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
