import Link from 'next/link';

import { ClipboardCheck, MapPin, PhoneCall } from 'lucide-react';

import { IconText } from '@/components/IconText';
import { TimeRange } from '@/components/time/TimeRange';
import { Badge } from '@/components/ui/badge';

import { formatDate } from '@/lib/formatters/date';
import type { DrivingLesson } from '@/lib/lesson/schemas';
import { toTelHref } from '@/lib/phone';
import { schoolRoutes } from '@/lib/routes';

import { getSettlementLessonPath } from '../../lekcje/lib/settlement-lesson';
import { CompleteLessonButton } from '../../lekcje/nadchodzace/components/CompleteLessonButton';
import { NoShowLessonButton } from '../../lekcje/nadchodzace/components/NoShowLessonButton';
import { OperationsQueueCard } from './OperationsQueueCard';

const PENDING_LESSONS_LIMIT = 4;

export const MyPendingLessonsCard = ({
    schoolSlug,
    lessons,
    totalCount,
    marker,
    ownOnly = false,
}: {
    schoolSlug: string;
    lessons: DrivingLesson[];
    totalCount: number;
    /** Set on the standalone tab, where this card is the whole subject. */
    marker?: boolean;
    /** The reader sees only their own lessons, so the empty list speaks to them. */
    ownOnly?: boolean;
}) => (
    <OperationsQueueCard
        title="Do potwierdzenia"
        marker={marker}
        description="Zaległe jazdy z poprzednich dni"
        icon={ClipboardCheck}
        iconColor="yellow"
        fullList={{
            href: schoolRoutes.lessonTab.format({
                schoolSlug,
                tab: 'rozliczenia',
            }),
            label: 'Pełna lista',
        }}
        items={lessons}
        totalCount={totalCount}
        limit={PENDING_LESSONS_LIMIT}
        itemKey={(lesson) => lesson.uuid}
        empty={{
            icon: ClipboardCheck,
            title: ownOnly ? 'Nie masz zaległych jazd' : 'Brak zaległych jazd',
            description:
                'Zaplanowane jazdy z poprzednich dni pojawią się tutaj, dopóki nie oznaczysz ich jako odbyte albo nieobecność.',
        }}
        moreSuffix="do potwierdzenia"
        rowClassName="border-destructive/20 bg-destructive/5 border"
    >
        {(lesson) => {
            // The row is for settling the lesson, so it opens the tab where that
            // is done, not the learner's list of lessons.
            const settlementHref = getSettlementLessonPath(
                schoolSlug,
                lesson.uuid,
            );

            return (
                <div className="flex items-start gap-3">
                    <TimeRange
                        startTime={lesson.startTime}
                        endTime={lesson.endTime}
                    />

                    <div className="min-w-0 flex-1 space-y-2">
                        <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                            <div className="min-w-0 space-y-1">
                                <Link
                                    href={settlementHref}
                                    className="hover:text-primary-text block truncate text-sm font-bold transition-colors max-sm:py-3"
                                >
                                    {lesson.studentName}
                                </Link>
                                <p className="text-muted-foreground truncate text-xs">
                                    {lesson.topicLabel}
                                </p>
                            </div>

                            <Badge
                                variant="destructive"
                                className="w-fit shrink-0"
                            >
                                {formatDate(lesson.date)}
                            </Badge>
                        </div>

                        <div className="text-muted-foreground space-y-1 text-xs">
                            {lesson.studentPhone && (
                                <IconText
                                    icon={PhoneCall}
                                    iconClassName="size-3"
                                    className="truncate"
                                >
                                    <a
                                        href={toTelHref(lesson.studentPhone)}
                                        className="hover:text-primary-text relative transition-colors max-sm:after:absolute max-sm:after:-inset-x-2 max-sm:after:-inset-y-[13px] max-sm:after:content-['']"
                                    >
                                        {lesson.studentPhone}
                                    </a>
                                </IconText>
                            )}

                            {lesson.startLocation && (
                                <IconText
                                    icon={MapPin}
                                    iconClassName="size-3"
                                    className="truncate"
                                >
                                    {lesson.startLocation}
                                </IconText>
                            )}
                        </div>

                        {/* The backend decides which outcome this reader may record. */}
                        {(lesson.canComplete || lesson.canMarkNoShow) && (
                            <div className="flex flex-wrap gap-2">
                                {lesson.canComplete && (
                                    <CompleteLessonButton
                                        schoolSlug={schoolSlug}
                                        lesson={lesson}
                                    />
                                )}
                                {lesson.canMarkNoShow && (
                                    <NoShowLessonButton
                                        schoolSlug={schoolSlug}
                                        lesson={lesson}
                                    />
                                )}
                            </div>
                        )}
                    </div>
                </div>
            );
        }}
    </OperationsQueueCard>
);
