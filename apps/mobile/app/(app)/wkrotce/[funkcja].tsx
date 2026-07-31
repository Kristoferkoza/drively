import { Stack, useLocalSearchParams } from 'expo-router';

import { Compass } from 'lucide-react-native';

import { EmptyState, Screen } from '@/components/ui';
import { findPlannedTab } from '@/features/navigation/tabs';

/**
 * Shared "w przygotowaniu" screen for menu entries whose mobile screen has not
 * landed yet.
 *
 * The alternative was leaving those entries out of the menu, which reads as
 * "this product has no calendar" instead of "not on the phone yet" - and the web
 * panel does have one. Mirrors the school-work placeholder
 * (app/(app)/szkola/[section].tsx); as each screen ships, its registry entry
 * flips to `built` and stops routing here.
 */
export default function PlannedFeatureScreen() {
    const { funkcja } = useLocalSearchParams<{ funkcja: string }>();
    const item = findPlannedTab(funkcja);

    return (
        <Screen edges={['bottom']} className="p-6">
            <Stack.Screen
                options={{ headerShown: true, title: item?.label ?? 'Wkrótce' }}
            />

            {item ? (
                <EmptyState
                    icon={item.icon}
                    title="W przygotowaniu"
                    description={`${item.label} działa już w panelu na komputerze. Wersja na telefon pojawi się w kolejnym wydaniu.`}
                />
            ) : (
                <EmptyState
                    icon={Compass}
                    title="Nie znaleziono"
                    description="Ta część aplikacji nie istnieje pod tym adresem."
                />
            )}
        </Screen>
    );
}
