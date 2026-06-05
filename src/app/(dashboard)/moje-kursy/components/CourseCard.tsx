import Link from 'next/link';

import {
    BookOpen,
    Building2,
    Calendar,
    Car,
    Clock,
    CreditCard,
    Phone,
    Shield,
    User,
} from 'lucide-react';

import { IconText } from '@/components/IconText';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

import { cn } from '@/lib/cn';
import { formatMoney } from '@/lib/formatters/money';
import { myCourseRoutes } from '@/lib/routes';

import { COURSE_STATUS_META, PAYMENT_STATUS_META } from '../lib/constants';
import type { MyCourse } from '../lib/schemas';
import {
    formatDateLabel,
    formatDateTimeLabel,
    formatLessonLabel,
} from '../lib/utils';
import { CourseInfoStat } from './CourseInfoStat';
import { CourseProgressRow } from './CourseProgressRow';

export const CourseCard = ({ course }: { course: MyCourse }) => {
    const statusMeta = COURSE_STATUS_META[course.status];
    const paymentMeta = course.payment
        ? PAYMENT_STATUS_META[course.payment.status]
        : null;
    const isActive = statusMeta.isActiveStyle === true;
    const title = course.courseLabel
        ? `Kat. ${course.category} — ${course.courseLabel}`
        : `Kat. ${course.category}`;
    const contactHref = course.school.email
        ? `mailto:${course.school.email}`
        : course.instructor.phone
          ? `tel:${course.instructor.phone.replace(/\s/g, '')}`
          : null;

    return (
        <Card
            className={cn(
                'border-border border shadow-sm transition-all',
                isActive && 'border-primary/30 ring-primary/10 ring-1',
            )}
        >
            <CardContent className="space-y-4 p-4">
                <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                    <div className="flex min-w-0 items-start gap-3">
                        <div
                            className={cn(
                                'flex size-11 shrink-0 items-center justify-center rounded-full text-lg font-bold',
                                isActive
                                    ? 'bg-primary text-primary-foreground'
                                    : 'bg-muted text-muted-foreground',
                            )}
                            aria-hidden="true"
                        >
                            {course.category}
                        </div>

                        <div className="min-w-0 space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                                <h2 className="text-foreground text-base font-bold">
                                    {title}
                                </h2>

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

                            <IconText
                                icon={Building2}
                                className="text-muted-foreground gap-1 text-xs"
                                iconClassName="size-3"
                            >
                                {course.school.name}, {course.school.city}
                            </IconText>
                        </div>
                    </div>

                    <div className="flex shrink-0 flex-wrap gap-2">
                        <Button size="xs" variant="outline" asChild>
                            <Link
                                href={myCourseRoutes.details.format({
                                    courseUuid: course.uuid,
                                })}
                            >
                                Szczegóły
                            </Link>
                        </Button>

                        {contactHref && (
                            <Button size="xs" variant="ghost" asChild>
                                <a href={contactHref}>Skontaktuj się</a>
                            </Button>
                        )}
                    </div>
                </div>

                <div className="bg-muted/50 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-md px-3 py-2 text-sm">
                    <IconText
                        icon={User}
                        className="gap-1 font-bold"
                        iconClassName="size-3"
                    >
                        {course.instructor.name}
                    </IconText>

                    {course.instructor.phone && (
                        <IconText
                            icon={Phone}
                            className="gap-1 whitespace-nowrap"
                            iconClassName="size-3"
                        >
                            {course.instructor.phone}
                        </IconText>
                    )}

                    {course.payment && (
                        <IconText
                            icon={CreditCard}
                            className="gap-1 whitespace-nowrap"
                            iconClassName="size-3"
                        >
                            {formatMoney(course.payment.amount)}
                        </IconText>
                    )}
                </div>

                <div className="grid gap-3 text-sm md:grid-cols-4">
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
                    <CourseInfoStat
                        icon={CreditCard}
                        label="Płatność"
                        value={paymentMeta?.label ?? 'Brak płatności'}
                    />
                </div>

                <div className="grid gap-3 border-t pt-4 md:grid-cols-3">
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
            </CardContent>
        </Card>
    );
};
