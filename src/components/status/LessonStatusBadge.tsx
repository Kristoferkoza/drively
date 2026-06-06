import { StatusBadge } from '@/components/entity';

import type { WorkLessonStatus } from '@/lib/lesson/schemas';
import {
    getCompactLessonStatusLabel,
    getLessonStatusLabel,
    getLessonStatusVariant,
} from '@/lib/status/lessons';

interface LessonStatusBadgeProps {
    status: WorkLessonStatus;
    compact?: boolean;
    hideScheduled?: boolean;
    showIcon?: boolean;
}

export const LessonStatusBadge = ({
    status,
    compact = false,
    hideScheduled = false,
    showIcon = false,
}: LessonStatusBadgeProps) => {
    if (hideScheduled && status === 'scheduled') {
        return null;
    }

    return (
        <StatusBadge
            label={
                compact
                    ? getCompactLessonStatusLabel(status)
                    : getLessonStatusLabel(status)
            }
            variant={getLessonStatusVariant(status)}
            showIcon={showIcon}
        />
    );
};
