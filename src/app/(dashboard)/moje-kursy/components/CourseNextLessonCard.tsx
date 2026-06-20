import { BookOpen, Calendar, Car, Clock3, MapPin } from 'lucide-react';

import { LessonStatusBadge } from '@/components/status';

import { formatDateTime } from '@/lib/formatters/date';
import type { DrivingLesson } from '@/lib/lesson/schemas';
import type { FormState } from '@/types/formState';

import { formatLessonLabel } from '../lib/utils';
import { CourseInfoStat } from './CourseInfoStat';
import { CourseLessonProposalResponseForm } from './CourseLessonProposalResponseForm';

interface CourseNextLessonCardProps {
    courseUuid: string;
    lesson: DrivingLesson | null;
    respondToLessonProposalAction: (
        prev: FormState,
        formData: FormData,
    ) => Promise<FormState>;
}

export const CourseNextLessonCard = ({
    courseUuid,
    lesson,
    respondToLessonProposalAction,
}: CourseNextLessonCardProps) => {
    if (!lesson) return null;

    const isProposal = lesson.requiresStudentConfirmation;

    return (
        <div className="space-y-4 rounded-xl bg-muted/40 p-4">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                <div className="space-y-1">
                    <h2 className="text-sm font-bold">Najbliższa lekcja</h2>
                    {isProposal ? (
                        <p className="text-muted-foreground text-sm">
                            Szkoła zaproponowała termin. Potwierdź go, żeby
                            trafił do Twojego planu jazd.
                        </p>
                    ) : null}
                </div>
                <LessonStatusBadge status={lesson.status} showIcon />
            </div>

            <div className="grid gap-3 text-sm md:grid-cols-2">
                <CourseInfoStat
                    icon={Calendar}
                    label="Termin"
                    value={formatLessonLabel(lesson)}
                />
                <CourseInfoStat
                    icon={Car}
                    label="Pojazd"
                    value={lesson.vehicleName}
                />
                <CourseInfoStat
                    icon={BookOpen}
                    label="Temat"
                    value={lesson.topicLabel}
                />
                {lesson.startLocation ? (
                    <CourseInfoStat
                        icon={MapPin}
                        label="Start"
                        value={lesson.startLocation}
                    />
                ) : null}
            </div>

            {isProposal ? (
                <div className="space-y-3 rounded-xl bg-card p-4 shadow-xs">
                    <div className="flex items-start gap-3 text-sm">
                        <Clock3
                            className="text-yellow-500 mt-0.5 size-4 shrink-0"
                            aria-hidden="true"
                        />
                        <div className="space-y-1">
                            <p className="font-bold">Czeka na Twoją decyzję</p>
                            <p className="text-muted-foreground">
                                Potwierdź lub odrzuć propozycję najpóźniej do{' '}
                                {formatDateTime(
                                    lesson.confirmationDeadlineAt,
                                    { fallback: '24 godzin przed startem' },
                                )}
                                . Po tym czasie propozycja wygaśnie.
                            </p>
                        </div>
                    </div>

                    <div className="grid gap-2 sm:grid-cols-2">
                        {lesson.canAcceptProposal ? (
                            <CourseLessonProposalResponseForm
                                courseUuid={courseUuid}
                                lessonUuid={lesson.uuid}
                                accepted
                                action={respondToLessonProposalAction}
                            />
                        ) : null}
                        {lesson.canDeclineProposal ? (
                            <CourseLessonProposalResponseForm
                                courseUuid={courseUuid}
                                lessonUuid={lesson.uuid}
                                accepted={false}
                                action={respondToLessonProposalAction}
                            />
                        ) : null}
                    </div>
                </div>
            ) : null}
        </div>
    );
};
