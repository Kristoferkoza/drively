import { View } from 'react-native';
import { router } from 'expo-router';

import { Group, NavRow, Row, Text } from '@/components/ui';
import { type SchoolMembershipDetail } from '@/features/memberships/api';
import { formatDate } from '@/lib/date';
import { hasCapability } from '@/lib/permissions/capabilities';
import { type Capabilities } from '@/lib/permissions/workPermissions';
import { plural } from '@/lib/plural';
import { schoolRoutes } from '@/lib/routes';

import { type DashboardLesson, type SchoolDashboard } from './dashboardApi';
import { type SchoolWorkSection } from './sections';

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
export function buildAttentionItems(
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

    // Waiting reviews (module `quality`) are work only for whoever may act on them.
    const quality =
        hasCapability(capabilities, 'reviews:manage') && slugOf('quality');
    const unread = data.reviews.pendingCount;
    if (quality && unread > 0) {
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
export function LessonRow({
    lesson,
    showDate = false,
    last = false,
}: {
    lesson: DashboardLesson;
    /** Past lessons are not from today, and the date is what says so. */
    showDate?: boolean;
    last?: boolean;
}) {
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
        <NavRow
            accessibilityLabel={`Jazda ${start}, ${lesson.studentName}`}
            onPress={() =>
                router.push(schoolRoutes.lesson.format({ uuid: lesson.uuid }))
            }
            last={last}
            leading={
                // A fixed column, so the hours line up down the group instead
                // of shifting with the length of a name.
                <View className="w-12 self-center">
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
            }
        >
            <Text weight="bold" className="text-dense">
                {lesson.studentName}
            </Text>
            <Text
                className="text-caption text-muted-foreground"
                style={{ fontVariant: ['tabular-nums'] }}
            >
                {meta}
            </Text>
        </NavRow>
    );
}

// The count leads the sentence rather than sitting in a badge: it decides
// whether the row is worth a tap, and it gives the group a column to scan.
export function AttentionRow({
    item,
    last,
}: {
    item: AttentionItem;
    last: boolean;
}) {
    return (
        <NavRow
            accessibilityLabel={`${item.title}. ${item.meta}`}
            onPress={() =>
                router.push(schoolRoutes.section.format({ section: item.slug }))
            }
            last={last}
        >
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
        </NavRow>
    );
}

export function SchoolFacts({ school }: { school: SchoolMembershipDetail }) {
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
