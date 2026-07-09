import { LessonStatusBadge as SharedLessonStatusBadge } from '@/components/status';

import type { WorkLessonStatus } from '@/lib/lesson/schemas';

export const LessonStatusBadge = ({ status }: { status: WorkLessonStatus }) => (
    <SharedLessonStatusBadge status={status} compact hideScheduled />
);
