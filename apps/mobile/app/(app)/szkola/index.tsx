import { ActivityIndicator, Pressable, View } from 'react-native';
import { Stack, router } from 'expo-router';

import { ChevronRight, ShieldOff } from 'lucide-react-native';

import {
    Button,
    Card,
    EmptyState,
    Heading,
    Screen,
    Text,
} from '@/components/ui';
import { useActiveSchool } from '@/features/memberships/ActiveSchoolProvider';
import {
    getAccessibleSchoolWorkSections,
    type SchoolWorkSection,
} from '@/features/schoolWork/sections';
import { useThemeColors } from '@/theme/useThemeColors';

export default function SchoolWorkHubScreen() {
    const { status, activeSchool, refetch } = useActiveSchool();

    const sections = activeSchool
        ? getAccessibleSchoolWorkSections(activeSchool.permissions)
        : [];

    return (
        // The native stack header owns the top inset, so only guard the bottom.
        <Screen scroll edges={['bottom']} className="gap-6 p-6">
            <Stack.Screen
                options={{ headerShown: true, title: 'Praca w szkole' }}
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
            ) : !activeSchool ? (
                <EmptyState
                    icon={ShieldOff}
                    title="Brak szkoły"
                    description="Nie pracujesz obecnie w żadnej szkole."
                />
            ) : (
                <>
                    <View className="gap-1">
                        <Heading>{activeSchool.schoolName}</Heading>
                        <Text className="text-muted-foreground">
                            {activeSchool.city}
                        </Text>
                    </View>

                    {sections.length === 0 ? (
                        <EmptyState
                            icon={ShieldOff}
                            title="Brak dostępu do sekcji"
                            description="Twoje uprawnienia nie obejmują żadnej sekcji panelu szkoły. Skontaktuj się z kierownikiem szkoły."
                        />
                    ) : (
                        <View className="gap-3">
                            {sections.map((section) => (
                                <SectionRow
                                    key={section.slug}
                                    section={section}
                                />
                            ))}
                        </View>
                    )}
                </>
            )}
        </Screen>
    );
}

function SectionRow({ section }: { section: SchoolWorkSection }) {
    const colors = useThemeColors();
    const Icon = section.icon;
    return (
        <Pressable
            accessibilityRole="button"
            accessibilityLabel={section.label}
            onPress={() => router.push(`/szkola/${section.slug}`)}
            className="active:opacity-80"
        >
            <Card className="flex-row items-center gap-3">
                <View className="h-10 w-10 items-center justify-center rounded-full bg-muted">
                    <Icon size={20} color={colors.primary} />
                </View>
                <View className="flex-1 gap-0.5">
                    <Text weight="bold">{section.label}</Text>
                    <Text className="text-sm text-muted-foreground">
                        {section.description}
                    </Text>
                </View>
                <ChevronRight size={20} color={colors['muted-foreground']} />
            </Card>
        </Pressable>
    );
}
