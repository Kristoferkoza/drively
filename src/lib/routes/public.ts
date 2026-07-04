import { routePath } from './path';

export const publicRoutes = {
    schoolsIndex: routePath('/szkoly-jazdy'),
    city: routePath('/szkoly-jazdy/{citySlug}'),
    school: routePath('/szkoly-jazdy/{citySlug}/{schoolSlug}'),
    courseOffer: routePath(
        '/szkoly-jazdy/{citySlug}/{schoolSlug}/kursy/{courseUuid}',
    ),
} as const;
