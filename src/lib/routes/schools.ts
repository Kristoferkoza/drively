import { routePath } from './path';

export const schoolRoutes = {
    list: routePath('/szkoly'),
    dashboard: routePath('/szkoly/{schoolUuid}'),
    section: routePath('/szkoly/{schoolUuid}/{section}'),
    school: routePath('/szkoly/{schoolUuid}/szkola'),
    operations: routePath('/szkoly/{schoolUuid}/operacje'),
    operationsTab: routePath('/szkoly/{schoolUuid}/operacje/{tab}'),
    availability: routePath('/szkoly/{schoolUuid}/dostepnosc'),
    lessons: routePath('/szkoly/{schoolUuid}/lekcje'),
    lessonTab: routePath('/szkoly/{schoolUuid}/lekcje/{tab}'),
    settings: routePath('/szkoly/{schoolUuid}/ustawienia'),
    settingsTab: routePath('/szkoly/{schoolUuid}/ustawienia/{tab}'),
    settingsAvailability: routePath(
        '/szkoly/{schoolUuid}/ustawienia/dostepnosc',
    ),
    settingsData: routePath('/szkoly/{schoolUuid}/ustawienia/dane'),
    settingsOrganization: routePath(
        '/szkoly/{schoolUuid}/ustawienia/organizacja',
    ),
    settingsPreferences: routePath(
        '/szkoly/{schoolUuid}/ustawienia/preferencje',
    ),
    pricing: routePath('/szkoly/{schoolUuid}/cennik'),
    services: routePath('/szkoly/{schoolUuid}/uslugi'),
    serviceOrders: routePath('/szkoly/{schoolUuid}/zamowienia-uslug'),
    students: routePath('/szkoly/{schoolUuid}/kursanci'),
    studentsWaitingInstructor: routePath(
        '/szkoly/{schoolUuid}/kursanci/oczekujacy',
    ),
    preferredInstructorQueue: routePath(
        '/szkoly/{schoolUuid}/kursanci/instruktorzy/{instructorUuid}/kolejka',
    ),
    student: routePath('/szkoly/{schoolUuid}/kursanci/{courseUuid}'),
    studentTab: routePath('/szkoly/{schoolUuid}/kursanci/{courseUuid}/{tab}'),
    staff: routePath('/szkoly/{schoolUuid}/pracownicy'),
    staffMember: routePath('/szkoly/{schoolUuid}/pracownicy/{staffUuid}'),
    staffRequests: routePath('/szkoly/{schoolUuid}/pracownicy/oczekujacy'),
    vehicles: routePath('/szkoly/{schoolUuid}/pojazdy'),
    vehiclesTab: routePath('/szkoly/{schoolUuid}/pojazdy/{tab}'),
    documents: routePath('/szkoly/{schoolUuid}/dokumenty'),
    finances: routePath('/szkoly/{schoolUuid}/finanse'),
    financesTab: routePath('/szkoly/{schoolUuid}/finanse/{tab}'),
    financesExport: routePath('/szkoly/{schoolUuid}/finanse/export'),
    exams: routePath('/szkoly/{schoolUuid}/egzaminy'),
    reviews: routePath('/szkoly/{schoolUuid}/opinie'),
    announcements: routePath('/szkoly/{schoolUuid}/ogloszenia'),
} as const;
