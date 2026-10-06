import {
    BookOpen,
    Calendar,
    CalendarClock,
    Car,
    Clock3,
    MapPin,
} from 'lucide-react';

import { IconText } from '@/components/IconText';
import { LessonStatusBadge } from '@/components/status';
import { Badge } from '@/components/ui/badge';
import {
    Card,
    CardAction,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';

import { formatDateTime } from '@/lib/formatters/date';
import type { DrivingLesson } from '@/lib/lesson/schemas';
import type { FormState } from '@/types/form-state';

import { COURSE_NEXT_LESSON_ANCHOR } from '../lib/course-paths';
import {
    AWAITING_LESSON_ENTRY_DESCRIPTION,
    AWAITING_LESSON_ENTRY_LABEL,
    formatLessonLabel,
} from '../lib/utils';
import { CourseInfoStat } from './CourseInfoStat';
import { ProposalResponseForm } from './ProposalResponseForm';

interface CourseNextLessonCardProps {
    courseUuid: string;
    lesson: DrivingLesson | null;
    /** `lesson.status` stays scheduled past its slot, so only this flag knows the future is gone. */
    awaitingSchoolConfirmation?: boolean;
    respondToLessonProposalAction: (
        prev: FormState,
        formData: FormData,
    ) => Promise<FormState>;
}

export const CourseNextLessonCard = ({
    courseUuid,
    lesson,
    awaitingSchoolConfirmation = false,
    respondToLessonProposalAction,
}: CourseNextLessonCardProps) => {
    if (!lesson) return null;

    const isProposal = lesson.requiresStudentConfirmation;

    return (
        <Card id={COURSE_NEXT_LESSON_ANCHOR} className="scroll-mt-6">
            <CardHeader>
                <IconText icon={CalendarClock} iconTone="primary">
                    <CardTitle>Najbliższa jazda</CardTitle>
                </IconText>
                <CardAction>
                    {awaitingSchoolConfirmation ? (
                        <Badge variant="warning">
                            {AWAITING_LESSON_ENTRY_LABEL}
                        </Badge>
                    ) : (
                        <LessonStatusBadge status={lesson.status} />
                    )}
                </CardAction>
                {awaitingSchoolConfirmation && (
                    <CardDescription>
                        {AWAITING_LESSON_ENTRY_DESCRIPTION}
                    </CardDescription>
                )}
                {isProposal && (
                    <CardDescription>
                        Szkoła zaproponowała termin. Potwierdź go, żeby trafił
                        do Twojego planu jazd.
                    </CardDescription>
                )}
            </CardHeader>

            <CardContent className="space-y-4">
                <div className="grid gap-3 sm:grid-cols-2">
                    <CourseInfoStat
                        icon={Calendar}
                        label="Termin"
                        value={formatLessonLabel(
                            lesson,
                            awaitingSchoolConfirmation,
                        )}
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
                    {lesson.startLocation && (
                        <CourseInfoStat
                            icon={MapPin}
                            label="Start"
                            value={lesson.startLocation}
                        />
                    )}
                </div>

                {isProposal && (
                    <div className="bg-muted/50 space-y-3 rounded-md p-4">
                        <div className="flex items-start gap-3 text-sm">
                            <Clock3
                                className="text-warning-text mt-0.5 size-4 shrink-0"
                                aria-hidden="true"
                            />
                            <div className="space-y-1">
                                <p className="font-bold">
                                    Czeka na Twoją decyzję
                                </p>
                                <p className="text-muted-foreground">
                                    Potwierdź lub odrzuć propozycję najpóźniej
                                    do{' '}
                                    {formatDateTime(
                                        lesson.confirmationDeadlineAt,
                                        {
                                            fallback: '24 godzin przed startem',
                                        },
                                    )}
                                    . Po tym czasie propozycja wygaśnie.
                                </p>
                            </div>
                        </div>

                        <div className="grid gap-2 sm:grid-cols-2">
                            {lesson.canAcceptProposal && (
                                <ProposalResponseForm
                                    courseUuid={courseUuid}
                                    entityFieldName="lessonUuid"
                                    entityUuid={lesson.uuid}
                                    accepted
                                    acceptLabel="Potwierdź termin"
                                    declineLabel="Odrzuć propozycję"
                                    action={respondToLessonProposalAction}
                                />
                            )}
                            {lesson.canDeclineProposal && (
                                <ProposalResponseForm
                                    courseUuid={courseUuid}
                                    entityFieldName="lessonUuid"
                                    entityUuid={lesson.uuid}
                                    accepted={false}
                                    acceptLabel="Potwierdź termin"
                                    declineLabel="Odrzuć propozycję"
                                    action={respondToLessonProposalAction}
                                />
                            )}
                        </div>
                    </div>
                )}
            </CardContent>
        </Card>
    );
};
