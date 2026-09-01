import { Stack, router, useLocalSearchParams } from 'expo-router';

import { Hammer } from 'lucide-react-native';

import { Button, EmptyState, Screen } from '@/components/ui';
import { useActiveSchool } from '@/features/memberships/ActiveSchoolProvider';
import { SchoolGate } from '@/features/memberships/SchoolGate';
import { getAccessibleSchoolWorkSections } from '@/features/schoolWork/sections';

// Shared "coming soon" screen for school-work areas whose real screens have not
// landed yet (D-G stacks). Concrete routes like szkola/kursanci.tsx take
// precedence over this catch-all as they ship, and today every slug the section
// registry knows has one, so what this file renders in this build is a refusal:
// a slug nothing claims is a slug no membership reaches.
//
// It also guards access: even though the hub hides inaccessible sections, a deep
// link must not reveal one the user's permissions don't cover (nav hiding is not
// authorization).
export default function SchoolWorkSectionPlaceholder() {
    const { section: slug } = useLocalSearchParams<{ section: string }>();
    const { status, activeSchool, refetch } = useActiveSchool();

    // The backend sends only the modules this membership reaches, so a slug
    // that is not among them is exactly the denial case, one lookup, no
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

    // A notification or a link kept from an older build opens this screen as
    // the root of the stack, so there is no back arrow over a refusal that no
    // retry can lift: a slug the registry does not know stays unknown. That is
    // the dead end QueryState's `secondaryAction` exists for (QA-MOBILE-029),
    // and SchoolGate has no slot for one, so the way out lives here, outside
    // the gate, where every state the gate can show reaches it.
    //
    // Where out is depends on whether this user works anywhere: without a
    // school the work hub answers with the same refusal and its tab is not in
    // the bar at all, so the start tab is the honest destination. `dismissTo`
    // pops back to the tab entry already sitting under this screen, where
    // `replace` would swap only the top of the stack and leave that entry
    // underneath, focused on a tab that may no longer be in the bar
    // (QA-MOBILE-031); with no such entry it navigates like any other link.
    const wayOut = activeSchool
        ? { label: 'Wróć do panelu szkoły', href: '/praca' }
        : { label: 'Wróć na start', href: '/' };

    return (
        <Screen edges={['bottom']} className="gap-4 p-6">
            <Stack.Screen
                options={{
                    title: section?.label ?? 'Sekcja',
                }}
            />

            <SchoolGate
                access={access}
                deniedDescription="Nie masz uprawnień do tej sekcji lub nie jest ona dostępna."
            >
                {/* Only a module the backend lists for mobile reaches this
                    branch, so "w przygotowaniu" is true of it, and the second
                    sentence still names where the work gets done today
                    (docs/backlog/mobile-parytet-2026.md, part 4). */}
                <EmptyState
                    icon={Hammer}
                    title="W przygotowaniu"
                    description="Ta sekcja pojawi się w aplikacji wkrótce. Do tego czasu otworzysz ją w panelu szkoły w przeglądarce."
                />
            </SchoolGate>

            {/* Not while the memberships load: which of the states this is has
                not been decided yet, and a way out of it would flash and go. */}
            {status !== 'loading' && (
                <Button
                    variant="outline"
                    size="sm"
                    onPress={() => router.dismissTo(wayOut.href)}
                >
                    {wayOut.label}
                </Button>
            )}
        </Screen>
    );
}
