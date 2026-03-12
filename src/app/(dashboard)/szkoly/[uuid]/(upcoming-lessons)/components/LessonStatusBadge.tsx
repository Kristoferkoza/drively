import { Badge } from '@/components/ui/badge';

import type { WorkLessonStatus } from '@/lib/lesson/schemas';

export const LessonStatusBadge = ({ status }: { status: WorkLessonStatus }) => {
    switch (status) {
        case 'completed':
            return <Badge variant="success">Zakończone</Badge>;

        case 'cancelled':
            return <Badge variant="destructive">Odwołane</Badge>;

        default:
            return null;
    }
};
