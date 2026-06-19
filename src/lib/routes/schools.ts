import { routePath } from './path';

export const schoolRoutes = {
    list: routePath('/szkoly'),
    dashboard: routePath('/szkoly/{schoolUuid}'),
    school: routePath('/szkoly/{schoolUuid}/szkola'),
    schoolData: routePath('/szkoly/{schoolUuid}/szkola/dane'),
    schoolWorkingHours: routePath(
        '/szkoly/{schoolUuid}/szkola/godziny-pracy',
    ),
    schoolOrganization: routePath(
        '/szkoly/{schoolUuid}/szkola/organizacja',
    ),
    schoolPreferences: routePath('/szkoly/{schoolUuid}/szkola/preferencje'),
    operations: routePath('/szkoly/{schoolUuid}/operacje'),
    operationsTab: routePath('/szkoly/{schoolUuid}/operacje/{tab}'),
    mySchedule: routePath('/szkoly/{schoolUuid}/szkola/moj-grafik'),
    vacations: routePath('/szkoly/{schoolUuid}/szkola/urlopy'),
    extraAvailability: routePath(
        '/szkoly/{schoolUuid}/szkola/dodatkowa-dostepnosc',
    ),
    lessons: routePath('/szkoly/{schoolUuid}/lekcje'),
    lessonTab: routePath('/szkoly/{schoolUuid}/lekcje/{tab}'),
    financeOffer: routePath('/szkoly/{schoolUuid}/finanse/oferta'),
    financeOfferTab: routePath('/szkoly/{schoolUuid}/finanse/oferta/{tab}'),
    pricing: routePath('/szkoly/{schoolUuid}/finanse/oferta/cennik'),
    services: routePath('/szkoly/{schoolUuid}/finanse/oferta/uslugi'),
    serviceOrders: routePath(
        '/szkoly/{schoolUuid}/finanse/oferta/zamowienia',
    ),
    students: routePath('/szkoly/{schoolUuid}/kursanci'),
    studentsWaitingInstructor: routePath(
        '/szkoly/{schoolUuid}/kursanci/oczekujacy',
    ),
    preferredInstructorQueue: routePath(
        '/szkoly/{schoolUuid}/kursanci/oczekujacy/instruktorzy/{instructorUuid}',
    ),
    student: routePath('/szkoly/{schoolUuid}/kursanci/{courseUuid}'),
    studentTab: routePath('/szkoly/{schoolUuid}/kursanci/{courseUuid}/{tab}'),
    staff: routePath('/szkoly/{schoolUuid}/pracownicy'),
    staffMember: routePath('/szkoly/{schoolUuid}/pracownicy/{staffUuid}'),
    staffRequests: routePath('/szkoly/{schoolUuid}/pracownicy/oczekujacy'),
    vehicles: routePath('/szkoly/{schoolUuid}/pojazdy'),
    vehiclesTab: routePath('/szkoly/{schoolUuid}/pojazdy/{tab}'),
    documents: routePath('/szkoly/{schoolUuid}/kursanci/dokumenty'),
    finances: routePath('/szkoly/{schoolUuid}/finanse'),
    financesTab: routePath('/szkoly/{schoolUuid}/finanse/{tab}'),
    financesExport: routePath('/szkoly/{schoolUuid}/finanse/export'),
    exams: routePath('/szkoly/{schoolUuid}/kursanci/egzaminy'),
    reviews: routePath('/szkoly/{schoolUuid}/opinie'),
    reviewsTab: routePath('/szkoly/{schoolUuid}/opinie/{tab}'),
    announcements: routePath('/szkoly/{schoolUuid}/szkola/ogloszenia'),
} as const;
