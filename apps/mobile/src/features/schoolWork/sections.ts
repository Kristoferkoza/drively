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

import {
    hasCapability,
    type SchoolPolicy,
} from '@/lib/permissions/capabilities';
import { type SchoolModule } from '@/lib/permissions/workPermissions';

// Which modules exist, in what order and who reaches them is the backend registry's
// answer. Mobile owns presentation and routing only. The one module the registry
// keeps off this list is analytics, school-wide reporting read at a desk.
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

// Finance is one row in front of two doors. The registry hands it to anybody with
// `finances:view` or `pricing:view`, the takings screen asks for the first and the
// price list for the second, so a member who may only price the offer used to tap
// the row and get a refusal, with no other way in.
const slugFor = (module: SchoolModule, policy: SchoolPolicy, slug: string) =>
    module.key === 'finances' &&
    !hasCapability(policy.capabilities, 'finances:view')
        ? 'oferta'
        : slug;

const toSection = (
    module: SchoolModule,
    policy: SchoolPolicy,
): SchoolWorkSection | null => {
    const presentation = SCHOOL_WORK_PRESENTATION[module.key];
    // A module this build has no screen for is skipped rather than routed
    // nowhere; the parity test is what makes the gap loud.
    if (!presentation) return null;

    return {
        key: module.key,
        label: module.label,
        description: module.description,
        ...presentation,
        slug: slugFor(module, policy, presentation.slug),
    };
};

export function getAccessibleSchoolWorkSections(
    policy: SchoolPolicy,
): SchoolWorkSection[] {
    return policy.modules
        .filter((module) => module.platforms.includes('mobile'))
        .map((module) => toSection(module, policy))
        .filter((section): section is SchoolWorkSection => section !== null);
}
