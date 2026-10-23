import type { CourseDocument } from '@/lib/course-readiness/schemas';

/** Delivered and not yet judged: the office has the paperwork and the learner has nothing left to do. */
export const isDocumentWaitingForSchool = (document: CourseDocument): boolean =>
    document.state === 'DELIVERED' && document.verifiedAt === null;
