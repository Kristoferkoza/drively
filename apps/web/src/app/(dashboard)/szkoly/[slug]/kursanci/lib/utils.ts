import type { CourseProgressSection } from './schemas';

export const getProgressPercentage = ({
    done,
    required,
}: CourseProgressSection) => {
    if (required <= 0) return 0;
    return Math.min(100, Math.round((done / required) * 100));
};

export const formatProgressValue = ({
    done,
    required,
}: CourseProgressSection) => `${done}/${required}`;
