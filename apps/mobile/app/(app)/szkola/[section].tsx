import { Stack, useLocalSearchParams } from 'expo-router';

import { Hammer } from 'lucide-react-native';

import { EmptyState, Screen } from '@/components/ui';
import { useActiveSchool } from '@/features/memberships/ActiveSchoolProvider';
import { SchoolGate } from '@/features/memberships/SchoolGate';
import { getAccessibleSchoolWorkSections } from '@/features/schoolWork/sections';

// Shared "coming soon" screen for school-work areas whose real screens have not
// landed yet (D-G stacks). Concrete routes like szkola/kursanci.tsx take
// precedence over this catch-all as they ship, so it shrinks over time.
//
// It also guards access: even though the hub hides inaccessible sections, a deep
// link must not reveal one the user's permissions don't cover (nav hiding is not
// authorization).
export default function SchoolWorkSectionPlaceholder() {
    const { section: slug } = useLocalSearchParams<{ section: string }>();
    const { status, activeSchool, refetch } = useActiveSchool();

    // The backend sends only the modules this membership reaches, so a slug
    // that is not among them is exactly the denial case — one lookup, no
    // second copy of the rule (SHELL-01).
    const section = activeSchool
        ? getAccessibleSchoolWorkSections(activeSchool).find(
              (s) => s.slug === slug,
          )
        : undefined;

    // Built by hand rather than through useSchoolAccess, because what decides
    // here is whether the slug is among this membership's sections, not a
    // single named capability. SchoolGate then renders the same four states as
    // every other school screen, which is the point (L26-HYG-09): this screen
    // used to spell them out again, and a second copy is a second thing to
    // forget when the wording changes.
    const access = {
        activeSchool,
        schoolUuid: section ? activeSchool?.uuid : undefined,
        allowed: !!section,
        status,
        refetch,
    };

    return (
        <Screen edges={['bottom']} className="p-6">
            <Stack.Screen
                options={{
                    headerShown: true,
                    title: section?.label ?? 'Sekcja',
                }}
            />

            <SchoolGate
                access={access}
                deniedDescription="Nie masz uprawnień do tej sekcji lub nie jest ona dostępna."
            >
                <EmptyState
                    icon={Hammer}
                    title="W przygotowaniu"
                    description="Ta sekcja panelu szkoły pojawi się wkrótce w aplikacji mobilnej."
                />
            </SchoolGate>
        </Screen>
    );
}
