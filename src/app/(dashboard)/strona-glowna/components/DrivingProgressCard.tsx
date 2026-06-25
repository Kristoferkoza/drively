import Link from 'next/link';

import { ArrowRight, Building2, CalendarClock, Car, Clock } from 'lucide-react';

import { IconText } from '@/components/IconText';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

import { formatNumber } from '@/lib/formatters/number';

interface DrivingProgressCardProps {
    courseTitle: string | null;
    schoolName: string | null;
    hoursCompleted: number;
    totalHours: number;
    nextLessonLabel: string | null;
    actionHref: string;
    actionLabel: string;
}

export const DrivingProgressCard = ({
    courseTitle,
    schoolName,
    hoursCompleted,
    totalHours,
    nextLessonLabel,
    actionHref,
    actionLabel,
}: DrivingProgressCardProps) => {
    const hasCourse = Boolean(courseTitle);

    return (
        <div className="shadow-card hover:shadow-card-hover rounded-2xl border border-gray-200 bg-white p-6 transition-shadow duration-300">
            <div className="min-w-0">
                <div className="min-w-0 space-y-3">
                    <IconText showBackground={true} icon={Car} bgColor="purple">
                        <span className="text-sm font-bold text-gray-950">
                            Praktyka
                        </span>
                    </IconText>

                    <div className="space-y-1">
                        <h3 className="font-archivo text-xl font-bold">
                            Jazdy praktyczne
                        </h3>
                        <p className="text-sm wrap-break-word text-gray-600">
                            {hasCourse
                                ? courseTitle
                                : 'Nie masz jeszcze aktywnego kursu.'}
                        </p>
                    </div>

                    {hasCourse ? (
                        <div className="space-y-2">
                            {schoolName && (
                                <IconText
                                    icon={Building2}
                                    textClassName="wrap-break-word"
                                    childrenAsText
                                >
                                    {schoolName}
                                </IconText>
                            )}

                            <IconText icon={Clock}>
                                Przejechane godziny:{' '}
                                <b>{formatNumber(hoursCompleted)}</b> /{' '}
                                {formatNumber(totalHours)}
                            </IconText>

                            {nextLessonLabel ? (
                                <Badge
                                    variant="pending"
                                    showIcon={false}
                                    className="max-w-full text-left leading-snug whitespace-normal"
                                >
                                    <CalendarClock
                                        className="size-3 shrink-0"
                                        aria-hidden="true"
                                    />
                                    {nextLessonLabel}
                                </Badge>
                            ) : (
                                <p className="text-sm text-gray-600">
                                    Brak zaplanowanej najbliższej jazdy.
                                </p>
                            )}
                        </div>
                    ) : (
                        <p className="text-sm text-gray-600">
                            Wybierz kategorię prawa jazdy i porównaj szkoły,
                            żeby rozpocząć pierwszy kurs.
                        </p>
                    )}

                    <Button className="group mt-2" asChild>
                        <Link href={actionHref}>
                            {actionLabel}
                            <ArrowRight
                                className="size-4 shrink-0 transition-transform group-hover:translate-x-1"
                                aria-hidden="true"
                            />
                        </Link>
                    </Button>
                </div>
            </div>
        </div>
    );
};
