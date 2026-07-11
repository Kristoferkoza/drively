import { ActivityIndicator, Pressable, View } from 'react-native';
import { Stack, router } from 'expo-router';

import { useQuery } from '@tanstack/react-query';
import { ChevronRight, ShieldOff } from 'lucide-react-native';

import {
    Button,
    Card,
    EmptyState,
    QueryState,
    Screen,
    Text,
} from '@/components/ui';
import { useActiveSchool } from '@/features/memberships/ActiveSchoolProvider';
import { fetchSchoolMembershipDetail } from '@/features/memberships/api';
import {
    DashboardSummary,
    canSeeDashboardSummary,
} from '@/features/schoolWork/DashboardSummary';
import { SchoolHomeHeader } from '@/features/schoolWork/SchoolHomeHeader';
import { SchoolSwitcher } from '@/features/schoolWork/SchoolSwitcher';
import { fetchSchoolDashboard } from '@/features/schoolWork/dashboardApi';
import {
    getAccessibleSchoolWorkSections,
    type SchoolWorkSection,
} from '@/features/schoolWork/sections';
import { useAuthErrorSignOut } from '@/lib/query/useAuthErrorSignOut';
import { useThemeColors } from '@/theme/useThemeColors';

export default function SchoolWorkHubScreen() {
    const { status, activeSchool, refetch } = useActiveSchool();
    const schoolUuid = activeSchool?.uuid;

    // Enriches the home with the school profile (identity, registry badge,
    // rating, categories). Sections below come from permissions and render
    // immediately, so a detail failure never blocks navigation.
    const detail = useQuery({
        queryKey: ['school-membership', schoolUuid],
        queryFn: () => fetchSchoolMembershipDetail(schoolUuid as string),
        enabled: !!schoolUuid,
    });
    // Manager KPI summary — heavier, and permission-zeroed per section on the
    // backend. Skip the fetch entirely when the user can't view any summary
    // section (e.g. a pure instructor), so they get no spurious spinner/error for
    // content that would render nothing. Its own query so a failure never blocks
    // the profile or the nav.
    const canSeeSummary =
        !!activeSchool && canSeeDashboardSummary(activeSchool.permissions);
    const dashboard = useQuery({
        queryKey: ['school-dashboard', schoolUuid],
        queryFn: () => fetchSchoolDashboard(schoolUuid as string),
        enabled: !!schoolUuid && canSeeSummary,
    });
    useAuthErrorSignOut(detail.error ?? dashboard.error);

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
                    <SchoolSwitcher />

                    <QueryState
                        isLoading={detail.isLoading}
                        isError={!!detail.error}
                        onRetry={detail.refetch}
                        errorText="Nie udało się wczytać profilu szkoły."
                    >
                        {detail.data ? (
                            <SchoolHomeHeader school={detail.data} />
                        ) : null}
                    </QueryState>

                    {canSeeSummary ? (
                        <QueryState
                            isLoading={dashboard.isLoading}
                            isError={!!dashboard.error}
                            onRetry={dashboard.refetch}
                            errorText="Nie udało się wczytać podsumowania."
                        >
                            {dashboard.data ? (
                                <DashboardSummary
                                    permissions={activeSchool.permissions}
                                    data={dashboard.data}
                                />
                            ) : null}
                        </QueryState>
                    ) : null}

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
