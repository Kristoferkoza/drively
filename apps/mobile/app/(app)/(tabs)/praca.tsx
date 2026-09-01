import { ActivityIndicator, Pressable, View } from 'react-native';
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

/**
 * The school-work hub, as an instructor opens it: what today holds, and what
 * is waiting for somebody.
 *
 * It used to open with four KPI tiles and continue with three cards of equal
 * weight. Tiles are exactly the pattern the learner feed dropped: a scoreboard
 * answers "how are we doing", and nobody opens this screen to ask that. Cards
 * of equal weight then made the school's identity, the manager's numbers and
 * the instructor's own day look like three interchangeable boxes.
 *
 * The school is the object of the screen, so it names the header together with
 * today's date and the few numbers that decide the day. There is no plate: a
 * school's initial is not a licence category, and a letter that stands for
 * nothing is worse than no letter (owner's note, rejected twice).
 *
 * Everything under the header is rows, ordered by what expires first: lessons
 * whose day has passed and are still open, then today's, then what needs a
 * decision from somebody, then the sections, then the school's own facts.
 *
 * The revoked-access notice sits above all of it, outside the state branch on
 * purpose: losing the last school leaves this screen with no header to hang the
 * notice under and no school to name, and that is the very case it exists for.
 */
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
                <View className="items-center py-10">
                    <ActivityIndicator />
                </View>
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

/**
 * The inset a QueryState needs while it is showing its own markup.
 *
 * QueryState's spinner and its error line carry no horizontal padding of their
 * own, and what they wrap on this screen is full-bleed groups that must not
 * gain any. So the padding belongs to the chrome, and only for as long as the
 * chrome is up: otherwise either the retry button sits flush against the screen
 * edge (it did) or every group loses its hairline to an inset (it would).
 */
function chromeInset(query: { isLoading: boolean; error: unknown }) {
    return query.isLoading || query.error ? 'px-5 pt-5' : undefined;
}

/**
 * The school numbers on the header, each gated by the same section-view
 * permission the backend uses to populate (vs. zero) that summary, so a zeroed
 * section never reaches somebody who simply cannot view that area and reads as
 * a real "0".
 *
 * The instructor's own lessons are deliberately not counted here. The backend
 * caps `myTodayLessons` and `myPendingLessons` at six each
 * (selectors/dashboard/lessons.py) and the payload carries no uncapped total,
 * so a stat taken from their length tells an instructor with nine lessons that
 * they have six. The groups below list what arrived and the "Wszystkie jazdy i
 * rozliczenia" row admits there may be more; neither of them claims to be a
 * total.
 *
 * Every label names its own numerator, because "Kadra 8 z 10" leaves the reader
 * to work out which of the two numbers they are looking at. `presentCount`
 * counts memberships in the ACTIVE state, not who turned up today, so "obecni"
 * would name something the payload does not carry.
 *
 * Three at most, which is what the header holds without turning into a
 * paragraph, so nothing here is ever dropped for want of room.
 */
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

/**
 * What is waiting for a decision, as opposed to what is on the calendar.
 *
 * Every number here already arrived in the payload and none of it was ever
 * shown: learners nobody teaches, staff waiting at the door, cars in the
 * workshop and opinions nobody has read were folded into a tile's helper line
 * or dropped entirely. For a manager they are the reason to open this screen.
 *
 * A row exists only when the membership can both view the section (the same
 * capability that gates its summary) and reach its module, so an attention row
 * never advertises a screen the section list withholds.
 */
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

/**
 * One lesson as a row.
 *
 * The whole row is the target, not the time: on a phone the thumb aims at a
 * band, and the student's phone number lives one screen away. This was a card
 * per lesson, which turned six lessons into six identical rounded rectangles
 * and pushed the last of them off the screen.
 */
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

/**
 * One thing waiting for somebody, as a row that opens the module it belongs to.
 *
 * The count leads the sentence rather than sitting in a corner as a badge: it
 * is the part that decides whether the row is worth a tap, and starting every
 * row with it gives the group a column to scan. No colour carries the state,
 * the sentence does.
 */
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

/**
 * What the school is, as opposed to what is happening in it today.
 *
 * This was a card at the top carrying the name, the registry badge, the rating
 * and the categories. The name is on the header now, and what is left is
 * reference: true every day, needed rarely, so it goes last and as rows. The
 * registry number arrives in the same payload and was never shown; here it
 * costs one line.
 *
 * `passRate` is deliberately absent. The payload carries the percentage but not
 * the sample it was computed from, and a school with no state-exam results yet
 * gets a 0 that reads as a verdict rather than as "no data" (the rule
 * `calculate_pass_rate` states for the same number elsewhere).
 */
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
