import {
    Building2,
    CalendarDays,
    CarFront,
    ClipboardList,
    MessageCircle,
    Star,
    UserCog,
    Users,
    WalletCards,
    type LucideIcon,
} from 'lucide-react-native';

import { type SchoolPolicy } from '@/lib/permissions/capabilities';
import { type SchoolModule } from '@/lib/permissions/workPermissions';

// SHELL-01: which modules exist, in what order, what they are called and who
// reaches them is the backend registry's answer (apps/schools/modules.py).
// Mobile owns presentation and routing only: the icon component for the shared
// lucide identifier, and the route segment under /szkola/. Screens land in the
// D-G stacks; until then a slug routes to the shared "w przygotowaniu" screen.
//
// The one module the registry still keeps off this list is `analytics`,
// school-wide reporting read at a desk. That difference is stated there, not
// discovered here.
type SchoolWorkPresentation = {
    slug: string;
    icon: LucideIcon;
};

const SCHOOL_WORK_PRESENTATION: Record<string, SchoolWorkPresentation> = {
    school: { slug: 'ustawienia', icon: Building2 },
    operations: { slug: 'skrzynka', icon: ClipboardList },
    lessons: { slug: 'zajecia', icon: CalendarDays },
    students: { slug: 'kursanci', icon: Users },
    messages: { slug: 'wiadomosci', icon: MessageCircle },
    staff: { slug: 'kadra', icon: UserCog },
    vehicles: { slug: 'pojazdy', icon: CarFront },
    finances: { slug: 'finanse', icon: WalletCards },
    quality: { slug: 'opinie', icon: Star },
};

export type SchoolWorkSection = SchoolWorkPresentation & {
    key: string;
    label: string;
    description: string;
};

const toSection = (module: SchoolModule): SchoolWorkSection | null => {
    const presentation = SCHOOL_WORK_PRESENTATION[module.key];
    // A module this build has no screen for is skipped rather than routed
    // nowhere; the parity test (SHELL-02) is what makes the gap loud.
    if (!presentation) return null;

    return {
        key: module.key,
        label: module.label,
        description: module.description,
        ...presentation,
    };
};

export function getAccessibleSchoolWorkSections(
    policy: SchoolPolicy,
): SchoolWorkSection[] {
    return policy.modules
        .filter((module) => module.platforms.includes('mobile'))
        .map(toSection)
        .filter((section): section is SchoolWorkSection => section !== null);
}
