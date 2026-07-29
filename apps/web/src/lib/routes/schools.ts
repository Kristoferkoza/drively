import { routePath } from './path';

export const schoolRoutes = {
    list: routePath('/szkoly'),
    dashboard: routePath('/szkoly/{schoolSlug}'),
    school: routePath('/szkoly/{schoolSlug}/szkola'),
    schoolData: routePath('/szkoly/{schoolSlug}/szkola/dane'),
    schoolMedia: routePath('/szkoly/{schoolSlug}/szkola/zdjecia'),
    schoolWorkingHours: routePath('/szkoly/{schoolSlug}/szkola/godziny-pracy'),
    schoolBranches: routePath('/szkoly/{schoolSlug}/szkola/oddzialy'),
    schoolBranch: routePath(
        '/szkoly/{schoolSlug}/szkola/oddzialy/{branchUuid}',
    ),
    schoolOrganization: routePath('/szkoly/{schoolSlug}/szkola/organizacja'),
    schoolPreferences: routePath('/szkoly/{schoolSlug}/szkola/preferencje'),
    schoolCalendar: routePath('/szkoly/{schoolSlug}/szkola/kalendarz'),
    lessonCalendar: routePath('/szkoly/{schoolSlug}/lekcje/kalendarz'),
    operations: routePath('/szkoly/{schoolSlug}/operacje'),
    operationsTab: routePath('/szkoly/{schoolSlug}/operacje/{tab}'),
    mySchedule: routePath('/szkoly/{schoolSlug}/szkola/moj-grafik'),
    vacations: routePath('/szkoly/{schoolSlug}/szkola/urlopy'),
    extraAvailability: routePath(
        '/szkoly/{schoolSlug}/szkola/dodatkowa-dostepnosc',
    ),
    lessons: routePath('/szkoly/{schoolSlug}/lekcje'),
    lessonTab: routePath('/szkoly/{schoolSlug}/lekcje/{tab}'),
    lessonDocumentationPrint: routePath(
        '/szkoly/{schoolSlug}/lekcje/{lessonUuid}/dokumentacja/wydruk',
    ),
    financeOffer: routePath('/szkoly/{schoolSlug}/finanse/oferta'),
    financeOfferTab: routePath('/szkoly/{schoolSlug}/finanse/oferta/{tab}'),
    pricing: routePath('/szkoly/{schoolSlug}/finanse/oferta/cennik'),
    services: routePath('/szkoly/{schoolSlug}/finanse/oferta/uslugi'),
    serviceOrders: routePath('/szkoly/{schoolSlug}/finanse/oferta/zamowienia'),
    students: routePath('/szkoly/{schoolSlug}/kursanci'),
    studentTheory: routePath('/szkoly/{schoolSlug}/kursanci/teoria'),
    studentExamSheet: routePath(
        '/szkoly/{schoolSlug}/kursanci/{courseUuid}/egzamin/{examUuid}',
    ),
    studentCompletionCertificate: routePath(
        '/szkoly/{schoolSlug}/kursanci/{courseUuid}/zaswiadczenie',
    ),
    studentTheorySchedule: routePath(
        '/szkoly/{schoolSlug}/kursanci/{courseUuid}/harmonogram-teorii',
    ),
    studentTheorySession: routePath(
        '/szkoly/{schoolSlug}/kursanci/teoria/{sessionUuid}',
    ),
    studentsWaitingInstructor: routePath(
        '/szkoly/{schoolSlug}/kursanci/oczekujacy',
    ),
    preferredInstructorQueue: routePath(
        '/szkoly/{schoolSlug}/kursanci/oczekujacy/instruktorzy/{instructorUuid}',
    ),
    student: routePath('/szkoly/{schoolSlug}/kursanci/{courseUuid}'),
    studentTab: routePath('/szkoly/{schoolSlug}/kursanci/{courseUuid}/{tab}'),
    studentDocumentationPrint: routePath(
        '/szkoly/{schoolSlug}/kursanci/{courseUuid}/dokumentacja/wydruk',
    ),
    staff: routePath('/szkoly/{schoolSlug}/pracownicy'),
    staffMember: routePath('/szkoly/{schoolSlug}/pracownicy/{staffUuid}'),
    staffRequests: routePath('/szkoly/{schoolSlug}/pracownicy/oczekujacy'),
    staffWorkload: routePath('/szkoly/{schoolSlug}/pracownicy/obciazenie'),
    vehicles: routePath('/szkoly/{schoolSlug}/pojazdy'),
    vehiclesTab: routePath('/szkoly/{schoolSlug}/pojazdy/{tab}'),
    documents: routePath('/szkoly/{schoolSlug}/kursanci/dokumenty'),
    finances: routePath('/szkoly/{schoolSlug}/finanse'),
    financesTab: routePath('/szkoly/{schoolSlug}/finanse/{tab}'),
    financesExport: routePath('/szkoly/{schoolSlug}/finanse/export'),
    exams: routePath('/szkoly/{schoolSlug}/kursanci/egzaminy'),
    analytics: routePath('/szkoly/{schoolSlug}/analityka'),
    reviews: routePath('/szkoly/{schoolSlug}/opinie'),
    reviewsTab: routePath('/szkoly/{schoolSlug}/opinie/{tab}'),
    announcements: routePath('/szkoly/{schoolSlug}/szkola/ogloszenia'),
    messages: routePath('/szkoly/{schoolSlug}/wiadomosci'),
    messageThread: routePath(
        '/szkoly/{schoolSlug}/wiadomosci/{enrollmentUuid}',
    ),
} as const;
