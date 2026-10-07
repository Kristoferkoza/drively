import { formatNumber } from '@/lib/formatters/number';

import type { CourseProgressSection } from './schemas';

export const formatProgressValue = ({
    done,
    required,
}: CourseProgressSection) => `${formatNumber(done)}/${formatNumber(required)}`;
