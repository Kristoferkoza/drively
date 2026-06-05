import Link from 'next/link';

import {
    BookOpen,
    Calendar,
    Car,
    Clock,
    CreditCard,
    Mail,
    Phone,
    Shield,
    User,
} from 'lucide-react';

import { IconText } from '@/components/IconText';
import { CourseReadinessCard } from '@/components/course-readiness/CourseReadinessCard';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import type { CourseReadiness } from '@/lib/course-readiness/schemas';
import { formatMoney } from '@/lib/formatters/money';
import { searchRoutes } from '@/lib/routes';
import type { FormState } from '@/types/formState';

import { COURSE_STATUS_META, PAYMENT_STATUS_META } from '../lib/constants';
import type { MyCourse } from '../lib/schemas';
import {
    formatDateLabel,
    formatDateTimeLabel,
    formatLessonLabel,
} from '../lib/utils';
import { CourseExamsCard } from './CourseExamsCard';
import { CourseInfoStat } from './CourseInfoStat';
import { CourseProgressRow } from './CourseProgressRow';
import { CourseReviewCard } from './CourseReviewCard';

interface CourseDetailsProps {
    course: MyCourse;
    readiness: CourseReadiness;
    createStateExamAction: (
        prev: FormState,
        formData: FormData,
    ) => Promise<FormState>;
    uploadDocumentAction: (
        prev: FormState,
        formData: FormData,
    ) => Promise<FormState>;
    createReviewAction: (
        prev: FormState,
        formData: FormData,
    ) => Promise<FormState>;
}

export const CourseDetails = ({
    course,
    readiness,
    createStateExamAction,
    uploadDocumentAction,
    createReviewAction,
}: CourseDetailsProps) => {
    const statusMeta = COURSE_STATUS_META[course.status];
    const paymentMeta = course.payment
        ? PAYMENT_STATUS_META[course.payment.status]
        : null;
    const title = course.courseLabel
        ? `Kat. ${course.category} — ${course.courseLabel}`
        : `Kat. ${course.category}`;

    return (
        <div className="grid gap-4 lg:grid-cols-[1.5fr_1fr]">
            <Card>
                <CardHeader className="space-y-3">
                    <div className="flex flex-wrap items-center gap-2">
                        <CardTitle>{title}</CardTitle>
                        <Badge
                            variant={statusMeta.badgeVariant}
                            showIcon={false}
                        >
                            {statusMeta.label}
                        </Badge>
                        {paymentMeta ? (
                            <Badge
                                variant={paymentMeta.badgeVariant}
                                showIcon={false}
                            >
                                {paymentMeta.label}
                            </Badge>
                        ) : (
                            <Badge variant="warning" showIcon={false}>
                                Brak płatności
                            </Badge>
                        )}
                    </div>

                    <p className="text-muted-foreground text-sm">
                        {course.school.name}, {course.school.city}
                    </p>
                </CardHeader>

                <CardContent className="space-y-5">
                    <div className="grid gap-3 md:grid-cols-3">
                        <CourseInfoStat
                            icon={Calendar}
                            label="Start kursu"
                            value={formatDateLabel(course.startedAt)}
                        />
                        <CourseInfoStat
                            icon={Clock}
                            label="Ostatnia lekcja"
                            value={formatDateTimeLabel(course.lastLessonAt)}
                        />
                        <CourseInfoStat
                            icon={Calendar}
                            label="Najbliższa lekcja"
                            value={formatLessonLabel(course.nextLesson)}
                        />
                    </div>

                    <div className="space-y-3 rounded-xl border p-4">
                        <h2 className="text-sm font-bold">Postęp kursu</h2>
                        <CourseProgressRow
                            icon={BookOpen}
                            label="Teoria"
                            progress={course.progress.theory}
                        />
                        <CourseProgressRow
                            icon={Shield}
                            label="Pierwsza pomoc"
                            progress={course.progress.firstAid}
                        />
                        <CourseProgressRow
                            icon={Car}
                            label="Praktyka"
                            progress={course.progress.practice}
                        />
                    </div>

                    <CourseReadinessCard
                        readiness={readiness}
                        uploadDocumentAction={uploadDocumentAction}
                    />

                    <CourseExamsCard
                        exams={course.exams}
                        createStateExamAction={createStateExamAction}
                    />

                    <CourseReviewCard
                        course={course}
                        createReviewAction={createReviewAction}
                    />

                    {course.nextLesson && (
                        <div className="rounded-xl border p-4">
                            <h2 className="text-sm font-bold">
                                Najbliższa lekcja
                            </h2>
                            <div className="mt-3 grid gap-3 text-sm md:grid-cols-2">
                                <CourseInfoStat
                                    icon={Calendar}
                                    label="Termin"
                                    value={formatLessonLabel(course.nextLesson)}
                                />
                                <CourseInfoStat
                                    icon={Car}
                                    label="Pojazd"
                                    value={course.nextLesson.vehicleName}
                                />
                            </div>
                        </div>
                    )}
                </CardContent>
            </Card>

            <div className="space-y-4">
                <Card>
                    <CardHeader>
                        <CardTitle>Instruktor</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                        <IconText icon={User} className="gap-2 font-bold">
                            {course.instructor.name}
                        </IconText>

                        {course.instructor.phone && (
                            <Button
                                variant="outline"
                                className="w-full"
                                asChild
                            >
                                <a
                                    href={`tel:${course.instructor.phone.replace(/\s/g, '')}`}
                                >
                                    <Phone
                                        className="size-4 shrink-0"
                                        aria-hidden="true"
                                    />
                                    Zadzwoń do instruktora
                                </a>
                            </Button>
                        )}
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>Płatność</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3 text-sm">
                        <CourseInfoStat
                            icon={CreditCard}
                            label="Status"
                            value={paymentMeta?.label ?? 'Brak płatności'}
                        />
                        <CourseInfoStat
                            icon={CreditCard}
                            label="Kwota"
                            value={
                                course.payment
                                    ? formatMoney(course.payment.amount)
                                    : '—'
                            }
                        />
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>Szkoła</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                        <p className="font-bold">{course.school.name}</p>
                        <p className="text-muted-foreground text-sm">
                            {course.school.city}
                        </p>

                        {course.school.email ? (
                            <Button
                                variant="outline"
                                className="w-full"
                                asChild
                            >
                                <a href={`mailto:${course.school.email}`}>
                                    <Mail
                                        className="size-4 shrink-0"
                                        aria-hidden="true"
                                    />
                                    Napisz do szkoły
                                </a>
                            </Button>
                        ) : course.school.phone ? (
                            <Button
                                variant="outline"
                                className="w-full"
                                asChild
                            >
                                <a
                                    href={`tel:${course.school.phone.replace(/\s/g, '')}`}
                                >
                                    <Phone
                                        className="size-4 shrink-0"
                                        aria-hidden="true"
                                    />
                                    Zadzwoń do szkoły
                                </a>
                            </Button>
                        ) : null}

                        <Button variant="ghost" className="w-full" asChild>
                            <Link href={searchRoutes.categoryPicker.format()}>
                                Znajdź kolejny kurs
                            </Link>
                        </Button>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
};
