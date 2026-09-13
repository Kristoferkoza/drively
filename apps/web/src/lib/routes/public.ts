import { routePath } from './path';

export const publicRoutes = {
    home: routePath('/'),
    theoryExam: routePath('/egzamin-teoretyczny'),
    theoryExamStart: routePath('/egzamin-teoretyczny/start'),
    schoolsIndex: routePath('/szkoly-jazdy'),
    forSchools: routePath('/dla-szkol-jazdy'),
    city: routePath('/szkoly-jazdy/{citySlug}'),
    school: routePath('/szkoly-jazdy/{citySlug}/{schoolSlug}'),
    courseOffer: routePath(
        '/szkoly-jazdy/{citySlug}/{schoolSlug}/kursy/{courseUuid}',
    ),
} as const;
