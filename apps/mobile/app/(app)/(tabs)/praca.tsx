import { View } from 'react-native';
import { router } from 'expo-router';

import { useQuery } from '@tanstack/react-query';
import { ClipboardList, ShieldOff } from 'lucide-react-native';

import {
    Button,
    EmptyState,
    Group,
    NavRow,
    QueryState,
    Screen,
    ScreenHeader,
    Spinner,
    Text,
    mapRows,
} from '@/components/ui';
import { useActiveSchool } from '@/features/memberships/ActiveSchoolProvider';
import { NoSchoolState } from '@/features/memberships/SchoolGate';
import { fetchSchoolMembershipDetail } from '@/features/memberships/api';
import { RevokedSchoolNotice } from '@/features/schoolWork/RevokedSchoolNotice';
import { SchoolSwitcher } from '@/features/schoolWork/SchoolSwitcher';
import {
    AttentionRow,
    LessonRow,
    SchoolFacts,
    buildAttentionItems,
} from '@/features/schoolWork/WorkHubRows';
import { canSeeDashboardSummary } from '@/features/schoolWork/dashboardAccess';
import {
    fetchSchoolDashboard,
    type SchoolDashboard,
} from '@/features/schoolWork/dashboardApi';
import { getAccessibleSchoolWorkSections } from '@/features/schoolWork/sections';
import { formatDayHeader, toWarsawISODate } from '@/lib/date';
import { hasCapability } from '@/lib/permissions/capabilities';
import { type Capabilities } from '@/lib/permissions/workPermissions';
import { keys } from '@/lib/query/keys';
import { useAuthErrorSignOut } from '@/lib/query/useAuthErrorSignOut';
import { schoolRoutes } from '@/lib/routes';

// Rows ordered by what expires first. The revoked-access notice sits outside the
// state branch on purpose: losing the last school leaves no header to hang it
// under and no school to name, which is the case it exists for.
export default function SchoolWorkHubScreen() {
    const { status, activeSchool, memberships, revokedSchool, refetch } =
        useActiveSchool();
    const schoolUuid = activeSchool?.uuid;

    // Enriches the home with the school profile (identity, registry badge,
    // rating, categories). Sections below come from permissions and render
    // immediately, so a detail failure never blocks navigation.
    const detail = useQuery({
        queryKey: keys.memberships.school(schoolUuid),
        queryFn: () => fetchSchoolMembershipDetail(schoolUuid as string),
        enabled: !!schoolUuid,
    });
    // One endpoint carries both the manager summary and the instructor's own
    // lessons, so it is fetched only when the user can see either block. Its own
    // query, so a failure never blocks the profile or the nav.
    const canSeeSummary =
        !!activeSchool && canSeeDashboardSummary(activeSchool.capabilities);
    const isInstructor = activeSchool?.permissions.canTeachLessons === true;
    const canSeeDashboard = canSeeSummary || isInstructor;
    const dashboard = useQuery({
        queryKey: keys.school.dashboard(schoolUuid),
        queryFn: () => fetchSchoolDashboard(schoolUuid as string),
        enabled: !!schoolUuid && canSeeDashboard,
    });
    useAuthErrorSignOut(detail.error ?? dashboard.error);

    const sections = activeSchool
        ? getAccessibleSchoolWorkSections(activeSchool)
        : [];

    // Both builders need the same two things, and neither of them exists until
    // the membership and the dashboard have landed.
    const capabilities = activeSchool?.capabilities;
    const summary = dashboard.data;
    const stats =
        capabilities && summary ? buildHeaderStats(capabilities, summary) : [];
    const attention =
        capabilities && summary
            ? buildAttentionItems(capabilities, summary, sections)
            : [];

    // The school's day, not the phone's: an instructor in another timezone still
    // works the school's Tuesday. `formatDayHeader` names the weekday in lower
    // case, which is right inside a sentence and wrong as the first word.
    const day = formatDayHeader(toWarsawISODate(new Date()));
    const dayLabel = day.charAt(0).toUpperCase() + day.slice(1);

    return (
        // A tab screen owns the top inset: the bar hides the navigator header,
        // so the header below is the only place this screen names itself.
        <Screen
            scroll
            edges={['top']}
            className="pb-6"
            onRefresh={async () => {
                refetch();
                await Promise.all([detail.refetch(), dashboard.refetch()]);
            }}
        >
            {/* Above the state branch: the notice usually explains 'no-school', when a revoked
                membership was the only one, and inside the data branch it would never show.
                The same signal gates the wrapper, which would spend its padding when empty. */}
            {revokedSchool && (
                <View className="px-5 pt-5">
                    <RevokedSchoolNotice />
                </View>
            )}

            {status === 'loading' ? (
                <Spinner label="Wczytuję dane szkoły" />
            ) : status === 'error' ? (
                <View className="gap-3 px-5 pt-6">
                    <Text className="text-destructive">
                        Nie udało się wczytać danych szkoły.
                    </Text>
                    <Button variant="outline" size="sm" onPress={refetch}>
                        Spróbuj ponownie
                    </Button>
                </View>
            ) : !activeSchool ? (
                <NoSchoolState />
            ) : (
                <>
                    <ScreenHeader
                        eyebrow={dayLabel}
                        title={activeSchool.schoolName}
                        stats={stats}
                    />

                    {/* With one membership the switcher only repeats the header's school name;
                        with several it changes which school these numbers belong to. */}
                    {memberships.length > 1 && (
                        <View className="px-5 pt-5">
                            <SchoolSwitcher />
                        </View>
                    )}

                    {canSeeDashboard && (
                        <View className={chromeInset(dashboard)}>
                            <QueryState
                                isLoading={dashboard.isLoading}
                                isError={!!dashboard.error}
                                onRetry={dashboard.refetch}
                                errorText="Nie udało się wczytać panelu."
                            >
                                {summary && (
                                    <>
                                        {isInstructor && (
                                            <>
                                                {/* Before today's lessons: an open
                                                    lesson from a past day has expired,
                                                    today's is still ahead. */}
                                                {/* The lesson list's name for this query
                                                    (LESSON_FILTERS); "Do uzupełnienia"
                                                    already names the signature queue. */}
                                                {summary.myPendingLessons
                                                    .length > 0 && (
                                                    <Group title="Do potwierdzenia">
                                                        {mapRows(
                                                            summary.myPendingLessons,
                                                            (
                                                                lesson,
                                                                { last },
                                                            ) => (
                                                                <LessonRow
                                                                    key={
                                                                        lesson.uuid
                                                                    }
                                                                    lesson={
                                                                        lesson
                                                                    }
                                                                    showDate
                                                                    last={last}
                                                                />
                                                            ),
                                                        )}
                                                    </Group>
                                                )}

                                                <Group title="Dzisiejsze jazdy">
                                                    {summary.myTodayLessons
                                                        .length > 0 ? (
                                                        summary.myTodayLessons.map(
                                                            (lesson) => (
                                                                <LessonRow
                                                                    key={
                                                                        lesson.uuid
                                                                    }
                                                                    lesson={
                                                                        lesson
                                                                    }
                                                                />
                                                            ),
                                                        )
                                                    ) : (
                                                        <Text className="border-b border-border px-5 py-3 text-dense text-muted-foreground">
                                                            Brak jazd na dziś.
                                                        </Text>
                                                    )}

                                                    {/* The backend caps both groups at 6,
                                                        so this row is the only way
                                                        to the rest. */}
                                                    <NavRow
                                                        icon={ClipboardList}
                                                        label="Wszystkie jazdy i rozliczenia"
                                                        onPress={() =>
                                                            router.push(
                                                                schoolRoutes.lessons.format(),
                                                            )
                                                        }
                                                        last
                                                    />
                                                </Group>
                                            </>
                                        )}

                                        {attention.length > 0 && (
                                            <Group title="Wymaga uwagi">
                                                {mapRows(
                                                    attention,
                                                    (item, { last }) => (
                                                        <AttentionRow
                                                            key={item.key}
                                                            item={item}
                                                            last={last}
                                                        />
                                                    ),
                                                )}
                                            </Group>
                                        )}
                                    </>
                                )}
                            </QueryState>
                        </View>
                    )}

                    {sections.length === 0 ? (
                        <EmptyState
                            icon={ShieldOff}
                            title="Brak dostępu do sekcji"
                            description="Twoje uprawnienia nie obejmują żadnej sekcji panelu szkoły. Skontaktuj się z kierownikiem szkoły."
                        />
                    ) : (
                        <Group title="Sekcje">
                            {mapRows(sections, (section, { last }) => (
                                <NavRow
                                    key={section.slug}
                                    icon={section.icon}
                                    label={section.label}
                                    description={section.description}
                                    last={last}
                                    onPress={() =>
                                        router.push(
                                            schoolRoutes.section.format({
                                                section: section.slug,
                                            }),
                                        )
                                    }
                                />
                            ))}
                        </Group>
                    )}

                    <View className={chromeInset(detail)}>
                        <QueryState
                            isLoading={detail.isLoading}
                            isError={!!detail.error}
                            onRetry={detail.refetch}
                            errorText="Nie udało się wczytać profilu szkoły."
                        >
                            {detail.data && (
                                <SchoolFacts school={detail.data} />
                            )}
                        </QueryState>
                    </View>
                </>
            )}
        </Screen>
    );
}

// QueryState's own markup carries no horizontal padding while the groups it
// wraps here are full bleed, so the inset lasts only as long as the chrome.
function chromeInset(query: { isLoading: boolean; error: unknown }) {
    return query.isLoading || query.error ? 'px-5 pt-5' : undefined;
}

// Each stat is gated by the same permission the backend uses to populate the
// summary, so a zero from a hidden section never reads as a real one. `presentCount`
// counts ACTIVE memberships rather than attendance, so no label may claim presence.
function buildHeaderStats(
    capabilities: Capabilities,
    data: SchoolDashboard,
): { label: string; value: string }[] {
    const stats: { label: string; value: string }[] = [];

    if (hasCapability(capabilities, 'students:view')) {
        stats.push({
            label: 'Aktywni kursanci',
            value: String(data.students.activeStudents),
        });
    }
    if (hasCapability(capabilities, 'staff:view')) {
        stats.push({
            label: 'Aktywna kadra',
            value: `${data.staff.presentCount} z ${data.staff.totalCount}`,
        });
    }
    if (hasCapability(capabilities, 'vehicles:view')) {
        stats.push({
            label: 'Dostępne pojazdy',
            value: `${data.vehicles.availableCount} z ${data.vehicles.allCount}`,
        });
    }

    return stats;
}
