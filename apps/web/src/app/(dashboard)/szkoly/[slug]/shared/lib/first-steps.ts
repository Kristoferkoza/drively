import { schoolRoutes } from '@/lib/routes';
import { hasCapability, type CapabilityName } from '@/lib/work-permissions';

import type { SchoolDashboardData } from '../../lib/schemas/dashboard';

interface FirstStep {
    key: 'offer' | 'hours' | 'vehicle' | 'staff' | 'student';
    title: string;
    description: string;
    href: string;
    actionLabel: string;
}

type Capabilities = Parameters<typeof hasCapability>[0];

// A school with no learner yet is still being set up: its counters are all
// zero, so the hub lists what can be done in the pilot instead. A step leaves
// once it is done or when this reader cannot take it.
export const getFirstSteps = (
    dashboard: SchoolDashboardData,
    capabilities: Capabilities,
    schoolSlug: string,
): FirstStep[] => {
    if (dashboard.students.activeStudents > 0) return [];

    const can = (capability: CapabilityName) =>
        hasCapability(capabilities, capability);
    const hoursSet = Object.values(dashboard.schoolAvailability).some(
        (day) => day.enabled,
    );
    const steps: (FirstStep & { done: boolean; allowed: boolean })[] = [
        {
            key: 'offer',
            title: 'Dodaj kurs do cennika',
            description:
                'Zapis kursanta wybiera kurs z cennika, a kurs niesie godziny, których wymaga kategoria.',
            href: schoolRoutes.pricing.format({ schoolSlug }),
            actionLabel: 'Przejdź do cennika',
            done: dashboard.pricing.totalOffersCount > 0,
            allowed: can('pricing:manage'),
        },
        {
            key: 'hours',
            title: 'Ustaw godziny pracy szkoły',
            description:
                'Jazdy planuje się w godzinach pracy szkoły, więc bez nich nie da się umówić pierwszej.',
            href: schoolRoutes.schoolWorkingHours.format({ schoolSlug }),
            actionLabel: 'Ustaw godziny',
            done: hoursSet,
            allowed: can('action:manage_school_availability'),
        },
        {
            key: 'vehicle',
            title: 'Dodaj pojazd',
            description:
                'Każda jazda ma przypisany pojazd, więc flota musi mieć choć jeden.',
            href: schoolRoutes.vehicles.format({ schoolSlug }),
            actionLabel: 'Przejdź do pojazdów',
            done: dashboard.vehicles.allCount > 0,
            allowed: can('vehicles:manage'),
        },
        {
            key: 'staff',
            title: 'Przyjmij instruktorów do zespołu',
            description:
                'Instruktorzy dołączają kodem dołączenia szkoły, a ich zgłoszenia zatwierdzasz na zakładce Zgłoszenia.',
            href: schoolRoutes.staffRequests.format({ schoolSlug }),
            actionLabel: 'Pokaż kod i zgłoszenia',
            // The reader is on the team already; anyone else counts.
            done: dashboard.staff.totalCount > 1,
            allowed: can('staff:manage'),
        },
        {
            key: 'student',
            title: 'Zapisz pierwszego kursanta',
            description:
                'Kursanta zapisujesz na kurs z cennika; od tej chwili centrum szkoły pokazuje liczniki.',
            href: schoolRoutes.students.format({ schoolSlug }),
            actionLabel: 'Przejdź do kursantów',
            done: false,
            allowed: can('students:manage'),
        },
    ];

    return steps
        .filter((step) => step.allowed && !step.done)
        .map(({ done: _done, allowed: _allowed, ...step }) => step);
};
