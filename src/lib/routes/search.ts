import { routePath } from './path';

export const searchRoutes = {
    root: routePath('/wyszukiwarka'),
    categoryPicker: routePath('/wyszukiwarka/wybierz-kategorie'),
    schools: routePath('/wyszukiwarka/szkoly'),
    school: routePath('/wyszukiwarka/szkoly/{schoolUuid}'),
    schoolReviews: routePath('/wyszukiwarka/szkoly/{schoolUuid}/opinie'),
    course: routePath('/wyszukiwarka/kursy/{courseUuid}'),
    courseCheckout: routePath('/wyszukiwarka/kursy/{courseUuid}/platnosc'),
    courseCheckoutSuccess: routePath(
        '/wyszukiwarka/kursy/{courseUuid}/platnosc/sukces',
    ),
} as const;
