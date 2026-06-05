import Link from 'next/link';

import { Calendar, Mail, Phone, Shield, Users } from 'lucide-react';

import { IconText } from '@/components/IconText';
import { DateTime } from '@/components/time/DateTime';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import { schoolRoutes } from '@/lib/routes';
import {
    getLessonStatusLabel,
    getLessonStatusVariant,
} from '@/lib/status/lessons';
import { WEEKDAYS, type TimeRange } from '@/lib/time';
import { getDayLabel } from '@/lib/time/utils';
import { PERMISSION_KEYS, getPermissionLabel } from '@/lib/work-permissions';
import { safeGet } from '@/utils/safeGet';

import type { StaffMemberDetails as StaffMemberDetailsType } from '../lib/schemas';

interface StaffMemberDetailsProps {
    staff: StaffMemberDetailsType;
    schoolUuid: string;
}

type StaffLesson = StaffMemberDetailsType['upcomingLessons'][number];
type StaffActiveStudent = StaffMemberDetailsType['activeStudents'][number];
type StaffDateException = StaffMemberDetailsType['dateExceptions'][number];

const LessonsList = ({
    emptyText,
    lessons,
}: {
    emptyText: string;
    lessons: StaffMemberDetailsType['upcomingLessons'];
}) => {
    if (lessons.length === 0) {
        return <p className="text-muted-foreground text-sm">{emptyText}</p>;
    }

    return (
        <div className="space-y-2">
            {lessons.map((lesson: StaffLesson) => (
                <div
                    key={lesson.uuid}
                    className="bg-muted flex flex-col gap-2 rounded-lg p-3 sm:flex-row sm:items-center sm:justify-between"
                >
                    <div className="space-y-1 text-sm">
                        <div className="font-bold">
                            <DateTime date={lesson.date} /> ·{' '}
                            {lesson.startTime.slice(0, 5)}-
                            {lesson.endTime.slice(0, 5)}
                        </div>
                        <div className="text-muted-foreground text-xs">
                            {lesson.studentName} · {lesson.vehicleName}
                        </div>
                    </div>
                    <Badge
                        variant={getLessonStatusVariant(lesson.status)}
                        showIcon={false}
                    >
                        {getLessonStatusLabel(lesson.status)}
                    </Badge>
                </div>
            ))}
        </div>
    );
};

export const StaffMemberDetails = ({
    staff,
    schoolUuid,
}: StaffMemberDetailsProps) => (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="space-y-6">
            <Card>
                <CardHeader>
                    <CardTitle>{staff.fullName}</CardTitle>
                    <p className="text-muted-foreground text-sm">
                        {staff.position || 'Pracownik szkoły'}
                    </p>
                </CardHeader>
                <CardContent className="grid gap-4 md:grid-cols-3">
                    <div className="rounded-xl border p-4">
                        <IconText icon={Users} className="text-sm font-bold">
                            Aktywni kursanci
                        </IconText>
                        <div className="mt-2 text-2xl font-bold">
                            {staff.activeStudents.length}
                        </div>
                    </div>
                    <div className="rounded-xl border p-4">
                        <IconText icon={Calendar} className="text-sm font-bold">
                            Nadchodzące lekcje
                        </IconText>
                        <div className="mt-2 text-2xl font-bold">
                            {staff.upcomingLessons.length}
                        </div>
                    </div>
                    <div className="rounded-xl border p-4">
                        <IconText icon={Shield} className="text-sm font-bold">
                            Kategorie
                        </IconText>
                        <div className="mt-2 text-sm font-bold">
                            {staff.categories.length > 0
                                ? staff.categories.join(', ')
                                : 'Brak'}
                        </div>
                    </div>
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle>Aktywni kursanci</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                    {staff.activeStudents.length > 0 ? (
                        staff.activeStudents.map(
                            (student: StaffActiveStudent) => (
                                <Link
                                    key={student.uuid}
                                    href={schoolRoutes.student.format({
                                        schoolUuid,
                                        courseUuid: student.uuid,
                                    })}
                                    className="hover:bg-muted block rounded-lg border p-3 transition"
                                >
                                    <div className="font-bold">
                                        {student.fullName}
                                    </div>
                                    <div className="text-muted-foreground text-xs">
                                        {student.email} ·{' '}
                                        {student.courseLabel ||
                                            student.category}
                                    </div>
                                </Link>
                            ),
                        )
                    ) : (
                        <p className="text-muted-foreground text-sm">
                            Ten pracownik nie ma jeszcze aktywnych kursantów
                            powiązanych z lekcjami.
                        </p>
                    )}
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle>Nadchodzące lekcje</CardTitle>
                </CardHeader>
                <CardContent>
                    <LessonsList
                        lessons={staff.upcomingLessons}
                        emptyText="Brak nadchodzących lekcji dla tego pracownika."
                    />
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle>Historia lekcji</CardTitle>
                </CardHeader>
                <CardContent>
                    <LessonsList
                        lessons={staff.lessonHistory}
                        emptyText="Brak zakończonych lub odwołanych lekcji."
                    />
                </CardContent>
            </Card>
        </div>

        <div className="space-y-4">
            <Card>
                <CardHeader>
                    <CardTitle>Dane kontaktowe</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                    <IconText icon={Mail} className="gap-2">
                        {staff.email}
                    </IconText>
                    {staff.phoneNumber && (
                        <Button variant="outline" className="w-full" asChild>
                            <a
                                href={`tel:${staff.phoneNumber.replace(/\s/g, '')}`}
                            >
                                <Phone
                                    className="size-4 shrink-0"
                                    aria-hidden="true"
                                />
                                Zadzwoń
                            </a>
                        </Button>
                    )}
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle>Role i uprawnienia</CardTitle>
                </CardHeader>
                <CardContent className="flex flex-wrap gap-2">
                    {PERMISSION_KEYS.map((permission) =>
                        safeGet(staff.permissions, permission) ? (
                            <Badge key={permission}>
                                {getPermissionLabel(permission)}
                            </Badge>
                        ) : null,
                    )}
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle>Dostępność tygodniowa</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3 text-sm">
                    {WEEKDAYS.map((day) => {
                        const availability = safeGet(
                            staff.weeklyAvailability,
                            day,
                        );
                        return (
                            <div
                                key={day}
                                className="flex justify-between gap-3 border-b pb-2 last:border-0 last:pb-0"
                            >
                                <span className="font-bold capitalize">
                                    {getDayLabel(day)}
                                </span>
                                <span className="text-muted-foreground text-right">
                                    {availability?.enabled &&
                                    availability.ranges.length > 0
                                        ? availability.ranges
                                              .map(
                                                  (range: TimeRange) =>
                                                      `${range.from}-${range.to}`,
                                              )
                                              .join(', ')
                                        : 'Niedostępny'}
                                </span>
                            </div>
                        );
                    })}
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle>Wyjątki i urlopy</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2 text-sm">
                    {staff.dateExceptions.length > 0 ? (
                        staff.dateExceptions.map((item: StaffDateException) => (
                            <div
                                key={item.uuid ?? `${item.date}-${item.from}`}
                                className="rounded-lg border p-3"
                            >
                                <div className="font-bold">
                                    <DateTime date={item.date} />
                                </div>
                                <div className="text-muted-foreground">
                                    {item.from}-{item.to} ·{' '}
                                    {item.isAvailable
                                        ? 'Dostępny'
                                        : 'Niedostępny'}
                                </div>
                                {item.note && (
                                    <div className="text-muted-foreground mt-1">
                                        {item.note}
                                    </div>
                                )}
                            </div>
                        ))
                    ) : (
                        <p className="text-muted-foreground">
                            Brak wyjątków dostępności.
                        </p>
                    )}
                </CardContent>
            </Card>
        </div>
    </div>
);
