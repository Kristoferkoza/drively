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
import { InstructorDashboard } from '@/features/schoolWork/InstructorDashboard';
import { RevokedSchoolNotice } from '@/features/schoolWork/RevokedSchoolNotice';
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
    // Dashboard — heavier; one endpoint carries both the manager KPI summary
    // (permission-zeroed per section) and the instructor's own lessons. Fetch it
    // only when the user can see EITHER block, so a member with neither (rare)
    // pays nothing and gets no spurious spinner/error. Its own query so a failure
    // never blocks the profile or the nav.
    const canSeeSummary =
        !!activeSchool && canSeeDashboardSummary(activeSchool.capabilities);
    const isInstructor = activeSchool?.permissions.canTeachLessons === true;
    const canSeeDashboard = canSeeSummary || isInstructor;
    const dashboard = useQuery({
        queryKey: ['school-dashboard', schoolUuid],
        queryFn: () => fetchSchoolDashboard(schoolUuid as string),
        enabled: !!schoolUuid && canSeeDashboard,
    });
    useAuthErrorSignOut(detail.error ?? dashboard.error);

    const sections = activeSchool
        ? getAccessibleSchoolWorkSections(activeSchool)
        : [];

    return (
        // The native stack header owns the top inset, so only guard the bottom.
        <Screen scroll edges={['bottom']} className="gap-6 p-6">
            <Stack.Screen
                options={{ headerShown: true, title: 'Praca w szkole' }}
            />

            <RevokedSchoolNotice />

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

                    {canSeeDashboard ? (
                        <QueryState
                            isLoading={dashboard.isLoading}
                            isError={!!dashboard.error}
                            onRetry={dashboard.refetch}
                            errorText="Nie udało się wczytać panelu."
                        >
                            {dashboard.data ? (
                                <View className="gap-6">
                                    {canSeeSummary ? (
                                        <DashboardSummary
                                            capabilities={
                                                activeSchool.capabilities
                                            }
                                            data={dashboard.data}
                                        />
                                    ) : null}
                                    {isInstructor ? (
                                        <InstructorDashboard
                                            data={dashboard.data}
                                        />
                                    ) : null}
                                </View>
                            ) : null}
                        </QueryState>
                    ) : null}

                    {/* The inbox is the school's own to-do list, so it sits
                        above the section grid rather than inside it: the grid
                        is where you go, this is what is waiting. */}
                    <Button
                        variant="outline"
                        onPress={() => router.push('/szkola/skrzynka')}
                    >
                        Do zrobienia w szkole
                    </Button>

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
