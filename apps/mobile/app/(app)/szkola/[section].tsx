import { Stack, router, useLocalSearchParams } from 'expo-router';

import { Hammer } from 'lucide-react-native';

import { Button, EmptyState, Screen } from '@/components/ui';
import { useActiveSchool } from '@/features/memberships/ActiveSchoolProvider';
import { SchoolGate } from '@/features/memberships/SchoolGate';
import { getAccessibleSchoolWorkSections } from '@/features/schoolWork/sections';
import { tabRoutes } from '@/lib/routes';

// A catch-all for school-work slugs with no screen yet. Concrete routes take
// precedence, and today every slug the registry knows has one, so what this
// renders is a refusal. It guards access too: hiding a tab is not authorization.
export default function SchoolWorkSectionPlaceholder() {
    const { section: slug } = useLocalSearchParams<{ section: string }>();
    const { status, activeSchool, refetch } = useActiveSchool();

    // The backend sends only the modules this membership reaches, so a slug
    // that is not among them is exactly the denial case, one lookup, no
    // second copy of the rule.
    const section = activeSchool
        ? getAccessibleSchoolWorkSections(activeSchool).find(
              (s) => s.slug === slug,
          )
        : undefined;

    // Built by hand rather than through `useSchoolAccess`, because what decides
    // here is whether the slug is among this membership's sections, not a named
    // capability. `SchoolGate` then renders the same four states as every screen.
    const access = {
        activeSchool,
        schoolUuid: section ? activeSchool?.uuid : undefined,
        allowed: !!section,
        status,
        refetch,
    };

    // A link kept from an older build opens this as the stack root, so there is no
    // back arrow over a refusal no retry can lift. `dismissTo` pops back to the tab
    // entry underneath, where `replace` would leave it focused on a dead tab.
    const wayOut = activeSchool
        ? { label: 'Wróć do panelu szkoły', href: tabRoutes.work.format() }
        : { label: 'Wróć na start', href: tabRoutes.home.format() };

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
