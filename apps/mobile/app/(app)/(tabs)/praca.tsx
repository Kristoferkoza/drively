import { Pressable, View } from 'react-native';
import { router } from 'expo-router';

import { useQuery } from '@tanstack/react-query';
import { ChevronRight, ClipboardList, ShieldOff } from 'lucide-react-native';

import {
    Button,
    EmptyState,
    Group,
    NavRow,
    QueryState,
    Row,
    Screen,
    ScreenHeader,
    Spinner,
    Text,
} from '@/components/ui';
import { useActiveSchool } from '@/features/memberships/ActiveSchoolProvider';
import {
    fetchSchoolMembershipDetail,
    type SchoolMembershipDetail,
} from '@/features/memberships/api';
import { RevokedSchoolNotice } from '@/features/schoolWork/RevokedSchoolNotice';
import { SchoolSwitcher } from '@/features/schoolWork/SchoolSwitcher';
import { canSeeDashboardSummary } from '@/features/schoolWork/dashboardAccess';
import {
    fetchSchoolDashboard,
    type DashboardLesson,
    type SchoolDashboard,
} from '@/features/schoolWork/dashboardApi';
import {
    getAccessibleSchoolWorkSections,
    type SchoolWorkSection,
} from '@/features/schoolWork/sections';
import { cn } from '@/lib/cn';
import { formatDate, formatDayHeader, toWarsawISODate } from '@/lib/date';
import { hasCapability } from '@/lib/permissions/capabilities';
import { type Capabilities } from '@/lib/permissions/workPermissions';
import { plural } from '@/lib/plural';
import { useAuthErrorSignOut } from '@/lib/query/useAuthErrorSignOut';
import { useThemeColors } from '@/theme/useThemeColors';

// The school names the header, with today's date and the numbers that decide
// the day. Everything under it is rows ordered by what expires first: overdue
// lessons, then today's, then what needs a decision, then the sections.
//
// The revoked-access notice sits outside the state branch on purpose: losing
// the last school leaves no header to hang it under and no school to name,
// which is the case it exists for.
export default function SchoolWorkHubScreen() {
    const { status, activeSchool, memberships, revokedSchool, refetch } =
        useActiveSchool();
    const schoolUuid = activeSchool?.uuid;

    // Enriches the home with the school profile (identity, registry badge,
    // rating, categories). Sections below come from permissions and render
    // immediately, so a detail failure never blocks navigation.
    const detail = useQuery({
        queryKey: ['school-membership', schoolUuid],
        queryFn: () => fetchSchoolMembershipDetail(schoolUuid as string),
        enabled: !!schoolUuid,
    });
    // Dashboard, heavier; one endpoint carries both the manager KPI summary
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

    // The school's day, not the phone's: an instructor whose device is set to
    // another timezone still works the school's Tuesday (L26-MOB-B01).
    // `formatDayHeader` names the weekday in lower case, which is right inside
    // a sentence and wrong as the first word of a label.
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
            {/* Above the state branch, because the state it explains is usually
                'no-school': the provider drops a revoked membership from the
                list, and when it was the only one there is no active school
                left. Inside the data branch both this notice and the single
                "Rozumiem" that clears it were unreachable in exactly the case
                they were written for. Only the notice knows whether it has
                anything to say, but an empty wrapper still spends its padding,
                so the same signal gates the layout. */}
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
                <EmptyState
                    icon={ShieldOff}
                    title="Brak szkoły"
                    description="Nie pracujesz obecnie w żadnej szkole."
                />
            ) : (
                <>
                    <ScreenHeader
                        eyebrow={dayLabel}
                        title={activeSchool.schoolName}
                        stats={stats}
                    />

                    {/* With a single membership the switcher is the school's
                        name a second time, and the header above already says
                        it. With several it is the control that changes which
                        school these numbers belong to. */}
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
                                                {/* Before today's jazdy on
                                                    purpose: a lesson whose day
                                                    has passed and is still open
                                                    has already expired, and
                                                    today's is still ahead. */}
                                                {/* "Do rozliczenia" matches the
                                                    lesson list's own name for
                                                    this exact query
                                                    (status=SCHEDULED,
                                                    scope=past - see
                                                    LESSON_FILTERS in
                                                    lessonFilters.ts). "Do
                                                    uzupełnienia" is already
                                                    taken by the documentation
                                                    signature queue one tap away
                                                    ("Wszystkie jazdy i
                                                    rozliczenia" -> that
                                                    NavRow), so reusing it here
                                                    made two different backlogs
                                                    read as one. */}
                                                {summary.myPendingLessons
                                                    .length > 0 && (
                                                    <Group title="Do rozliczenia">
                                                        {summary.myPendingLessons.map(
                                                            (lesson, index) => (
                                                                <LessonRow
                                                                    key={
                                                                        lesson.uuid
                                                                    }
                                                                    lesson={
                                                                        lesson
                                                                    }
                                                                    showDate
                                                                    last={
                                                                        index ===
                                                                        summary
                                                                            .myPendingLessons
                                                                            .length -
                                                                            1
                                                                    }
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

                                                    {/* The backend caps both
                                                        groups at 6, so this is
                                                        the only way to see the
                                                        rest, and the only place
                                                        that says there is a
                                                        rest. */}
                                                    <NavRow
                                                        icon={ClipboardList}
                                                        label="Wszystkie jazdy i rozliczenia"
                                                        onPress={() =>
                                                            router.push(
                                                                '/szkola/jazdy',
                                                            )
                                                        }
                                                        last
                                                    />
                                                </Group>
                                            </>
                                        )}

                                        {attention.length > 0 && (
                                            <Group title="Wymaga uwagi">
                                                {attention.map(
                                                    (item, index) => (
                                                        <AttentionRow
                                                            key={item.key}
                                                            item={item}
                                                            last={
                                                                index ===
                                                                attention.length -
                                                                    1
                                                            }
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
                            {sections.map((section, index) => (
                                <NavRow
                                    key={section.slug}
                                    icon={section.icon}
                                    label={section.label}
                                    description={section.description}
                                    className={
                                        index < sections.length - 1
                                            ? 'border-b border-border'
                                            : undefined
                                    }
                                    onPress={() =>
                                        router.push(`/szkola/${section.slug}`)
                                    }
                                    last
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

// Each stat is gated by the same section-view permission the backend uses to
// populate the summary, so a zero from a hidden section never reads as a real
// one. The instructor's own lessons are not counted: the backend caps those
// lists at six each and sends no uncapped total. `presentCount` counts ACTIVE
// memberships rather than attendance, so no label may say "obecni".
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

type AttentionItem = {
    key: string;
    /** The section slug this row opens, taken from the accessible modules. */
    slug: string;
    title: string;
    meta: string;
};

// A row exists only when the membership can both view the section, by the same
// capability that gates its summary, and reach its module, so an attention row
// never advertises a screen the section list withholds.
function buildAttentionItems(
    capabilities: Capabilities,
    data: SchoolDashboard,
    sections: SchoolWorkSection[],
): AttentionItem[] {
    const slugOf = (moduleKey: string) =>
        sections.find((section) => section.key === moduleKey)?.slug;
    const items: AttentionItem[] = [];

    const students = slugOf('students');
    const waiting = data.students.unassignedActiveStudents;
    if (
        students &&
        waiting > 0 &&
        hasCapability(capabilities, 'students:view')
    ) {
        items.push({
            key: 'students',
            slug: students,
            title: `${waiting} ${plural(waiting, 'kursant', 'kursanci', 'kursantów')} bez instruktora`,
            // No pronoun: the title above already names who, and "ich" would
            // disagree with a count of one.
            meta: 'Nikt nie poprowadzi jazd',
        });
    }

    const staff = slugOf('staff');
    const joining = data.staff.pendingCount;
    if (staff && joining > 0 && hasCapability(capabilities, 'staff:view')) {
        items.push({
            key: 'staff',
            slug: staff,
            title: `${joining} ${plural(joining, 'prośba', 'prośby', 'próśb')} o dołączenie do kadry`,
            meta: 'Ktoś czeka na dostęp do szkoły',
        });
    }

    const vehicles = slugOf('vehicles');
    const inService = data.vehicles.inServiceCount;
    if (
        vehicles &&
        inService > 0 &&
        hasCapability(capabilities, 'vehicles:view')
    ) {
        items.push({
            key: 'vehicles',
            slug: vehicles,
            title: `${inService} ${plural(inService, 'pojazd', 'pojazdy', 'pojazdów')} w serwisie`,
            // "Serwis" is the subject for the same reason: "na nich" is plural
            // and one car in service is the common case.
            meta: 'Serwis blokuje planowanie jazd',
        });
    }

    // The reviews module is registered as `quality`; the capability keeps the
    // backend's own name.
    const quality = slugOf('quality');
    const unread = data.reviews.pendingCount;
    if (quality && unread > 0 && hasCapability(capabilities, 'reviews:view')) {
        items.push({
            key: 'quality',
            slug: quality,
            title: `${unread} ${plural(unread, 'opinia', 'opinie', 'opinii')} do sprawdzenia`,
            meta: 'Nowe opinie kursantów o szkole',
        });
    }

    return items;
}

// The whole row is the target rather than the time: a thumb aims at a band, and
// the student's phone number lives one screen away.
function LessonRow({
    lesson,
    showDate = false,
    last = false,
}: {
    lesson: DashboardLesson;
    /** Past lessons are not from today, and the date is what says so. */
    showDate?: boolean;
    last?: boolean;
}) {
    const colors = useThemeColors();
    // "HH:MM:SS" -> "HH:MM".
    const start = lesson.startTime.slice(0, 5);
    const end = lesson.endTime.slice(0, 5);
    const meta = [
        showDate ? formatDate(lesson.date) : null,
        `kat. ${lesson.category}`,
        lesson.topicLabel,
    ]
        .filter(Boolean)
        .join(' · ');

    return (
        <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Jazda ${start}, ${lesson.studentName}`}
            onPress={() => router.push(`/szkola/jazda/${lesson.uuid}`)}
            className={cn(
                'min-h-[44px] flex-row items-center gap-3 px-5 py-3 active:bg-muted',
                !last && 'border-b border-border',
            )}
        >
            {/* A fixed column, so the hours line up down the group instead of
                shifting with the length of a name. */}
            <View className="w-12">
                <Text
                    weight="bold"
                    className="text-dense"
                    style={{ fontVariant: ['tabular-nums'] }}
                >
                    {start}
                </Text>
                <Text
                    className="text-caption text-muted-foreground"
                    style={{ fontVariant: ['tabular-nums'] }}
                >
                    {end}
                </Text>
            </View>

            <View className="flex-1 gap-0.5">
                <Text weight="bold" className="text-dense">
                    {lesson.studentName}
                </Text>
                <Text
                    className="text-caption text-muted-foreground"
                    style={{ fontVariant: ['tabular-nums'] }}
                >
                    {meta}
                </Text>
            </View>

            <ChevronRight size={20} color={colors['muted-foreground']} />
        </Pressable>
    );
}

// The count leads the sentence rather than sitting in a badge: it decides
// whether the row is worth a tap, and it gives the group a column to scan.
function AttentionRow({ item, last }: { item: AttentionItem; last: boolean }) {
    const colors = useThemeColors();

    return (
        <Pressable
            accessibilityRole="button"
            accessibilityLabel={item.title}
            accessibilityHint={item.meta}
            onPress={() => router.push(`/szkola/${item.slug}`)}
            className={cn(
                'min-h-[44px] flex-row items-center gap-3 px-5 py-3 active:bg-muted',
                !last && 'border-b border-border',
            )}
        >
            <View className="flex-1 gap-0.5">
                <Text
                    weight="bold"
                    className="text-dense"
                    style={{ fontVariant: ['tabular-nums'] }}
                >
                    {item.title}
                </Text>
                <Text className="text-caption text-muted-foreground">
                    {item.meta}
                </Text>
            </View>

            <ChevronRight size={20} color={colors['muted-foreground']} />
        </Pressable>
    );
}

// Reference facts: true every day, needed rarely, so they go last and as rows.
// `passRate` is absent on purpose, because the payload carries the percentage
// but not its sample, and a school with no results yet gets a 0 that reads as a
// verdict rather than as "no data".
function SchoolFacts({ school }: { school: SchoolMembershipDetail }) {
    // city is always present; street/postalCode may be blank.
    const address = [
        school.street,
        `${school.postalCode} ${school.city}`.trim(),
    ]
        .filter(Boolean)
        .join(', ');
    const rated = school.reviewCount > 0;

    return (
        <Group title="O szkole">
            <Row label="Adres" value={address} />
            <Row
                label="Ocena"
                // A school nobody has reviewed averages 0, and "0,0" reads as a
                // terrible school rather than as an unrated one. Polish writes
                // the decimal with a comma.
                value={
                    rated ? school.rating.toFixed(1).replace('.', ',') : 'brak'
                }
                hint={
                    rated
                        ? `${school.reviewCount} ${plural(school.reviewCount, 'opinia', 'opinie', 'opinii')}`
                        : undefined
                }
            />
            <Row
                label="Kategorie"
                value={
                    school.categories.length > 0
                        ? school.categories.join(' ')
                        : 'brak'
                }
            />
            <Row
                label="Rejestr"
                value={school.registryNumber || 'brak'}
                hint={school.isRegistryVerified ? 'zweryfikowana' : undefined}
                last
            />
        </Group>
    );
}
