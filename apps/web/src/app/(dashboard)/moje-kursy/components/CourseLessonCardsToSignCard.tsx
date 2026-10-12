import { Car, FileSignature, UserRound } from 'lucide-react';

import { IconText } from '@/components/IconText';
import { DateTime } from '@/components/time/DateTime';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import { formatDate } from '@/lib/formatters/date';
import { formatPracticeHours } from '@/lib/formatters/number';
import type { FormState } from '@/types/form-state';

import { COURSE_LESSON_CARDS_ANCHOR } from '../lib/course-paths';
import type { MyCourseLessonCard } from '../lib/schemas';
import { LessonCardSignForm } from './LessonCardSignForm';

interface CourseLessonCardsToSignCardProps {
    courseUuid: string;
    cards: MyCourseLessonCard[];
    signAction: (prev: FormState, formData: FormData) => Promise<FormState>;
}

export const CourseLessonCardsToSignCard = ({
    courseUuid,
    cards,
    signAction,
}: CourseLessonCardsToSignCardProps) => {
    if (cards.length === 0) return null;

    return (
        <Card id={COURSE_LESSON_CARDS_ANCHOR} className="scroll-mt-6">
            <CardHeader>
                <IconText icon={FileSignature} iconTone="primary">
                    <CardTitle>Karty jazd do podpisu</CardTitle>
                </IconText>
                <p className="text-muted-foreground text-sm">
                    Instruktor podpisał te karty. Twój podpis zamyka
                    dokumentację jazdy i zastępuje podpis na papierze.
                </p>
            </CardHeader>
            <CardContent className="space-y-3">
                {cards.map((card) => (
                    <div
                        key={card.uuid}
                        className="bg-muted/40 space-y-3 rounded-md p-3 text-sm"
                    >
                        <div className="space-y-1">
                            <p className="font-bold">
                                <DateTime date={card.lessonDate} /> ·{' '}
                                <DateTime date={card.startedAt} format="time" />
                                {' - '}
                                <DateTime date={card.endedAt} format="time" />
                            </p>
                            <p className="text-muted-foreground">
                                Kategoria {card.categorySnapshot} ·{' '}
                                {card.durationMinutes} min ·{' '}
                                {formatPracticeHours(card.practiceUnits)}
                            </p>
                        </div>

                        <div className="text-muted-foreground space-y-1">
                            <IconText icon={UserRound} className="gap-2">
                                {card.instructorNameSnapshot}
                            </IconText>
                            {card.vehicleRegistrationSnapshot && (
                                <IconText icon={Car} className="gap-2">
                                    {card.vehicleRegistrationSnapshot}
                                </IconText>
                            )}
                        </div>

                        {card.officialTopic && <p>{card.officialTopic}</p>}

                        <LessonCardSignForm
                            courseUuid={courseUuid}
                            lessonUuid={card.lessonUuid}
                            lessonLabel={formatDate(card.lessonDate)}
                            action={signAction}
                        />
                    </div>
                ))}
            </CardContent>
        </Card>
    );
};
