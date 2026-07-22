import { ActivityIndicator, View } from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';

import { Hammer, ShieldOff } from 'lucide-react-native';

import { Button, EmptyState, Screen, Text } from '@/components/ui';
import { useActiveSchool } from '@/features/memberships/ActiveSchoolProvider';
import { getAccessibleSchoolWorkSections } from '@/features/schoolWork/sections';

// Shared "coming soon" screen for school-work areas whose real screens have not
// landed yet (D-G stacks). Concrete routes like szkola/kursanci.tsx take
// precedence over this catch-all as they ship, so it shrinks over time.
//
// It also guards access: even though the hub hides inaccessible sections, a deep
// link must not reveal one the user's permissions don't cover (nav hiding is not
// authorization). We branch on the membership status first so a cold-start deep
// link doesn't flash "Brak dostępu" before memberships resolve, and so a genuine
// fetch error is not disguised as a permission denial.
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
    const allowed = !!section;

    return (
        <Screen edges={['bottom']} className="p-6">
            <Stack.Screen
                options={{
                    headerShown: true,
                    title: section?.label ?? 'Sekcja',
                }}
            />

            {status === 'loading' ? (
                <View className="items-center py-10">
                    <ActivityIndicator />
                </View>
            ) : status === 'error' ? (
                <View className="gap-3">
                    <Text className="text-destructive">
                        Nie udało się wczytać danych szkoły.
                    </Text>
                    <Button variant="outline" size="sm" onPress={refetch}>
                        Spróbuj ponownie
                    </Button>
                </View>
            ) : allowed ? (
                <EmptyState
                    icon={Hammer}
                    title="W przygotowaniu"
                    description="Ta sekcja panelu szkoły pojawi się wkrótce w aplikacji mobilnej."
                />
            ) : (
                <EmptyState
                    icon={ShieldOff}
                    title="Brak dostępu"
                    description="Nie masz uprawnień do tej sekcji lub nie jest ona dostępna."
                />
            )}
        </Screen>
    );
}
