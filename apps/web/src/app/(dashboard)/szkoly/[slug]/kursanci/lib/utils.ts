import type { CourseProgressSection } from './schemas';

export const formatProgressValue = ({
    done,
    required,
}: CourseProgressSection) => `${done}/${required}`;
