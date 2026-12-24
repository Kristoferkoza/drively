import { DetailItem, DetailList } from '@/components/detail-list';
import { Badge } from '@/components/ui/badge';

import { cn } from '@/lib/cn';

import {
    INSTRUCTOR_SIGNS_AT,
    LEARNER_SIGNS_AT,
    LESSON,
    formatClock,
} from '../lib/lesson';

interface LessonCardProps {
    /** Minutes since the lesson ended; decides which signatures are already there. */
    minute: number;
    className?: string;
}

const Signature = ({
    who,
    signedAt,
    minute,
}: {
    who: string;
    signedAt: number;
    minute: number;
}) => {
    const signed = minute >= signedAt;

    return (
        <div className="flex items-center justify-between gap-3">
            <span className="text-sm">{who}</span>
            <Badge variant={signed ? 'success' : 'pending'}>
                {signed ? `Podpisano ${formatClock(signedAt)}` : 'Czeka'}
            </Badge>
        </div>
    );
};

const FACTS = [
    { label: 'Temat', value: LESSON.topic },
    { label: 'Dystans', value: LESSON.distance },
    { label: 'Auto', value: LESSON.car },
];

/** The lesson record as the product shows it, cut down to what the story needs. */
export const LessonCard = ({ minute, className }: LessonCardProps) => (
    <div
        className={cn(
            'border-border bg-card relative overflow-hidden rounded-lg border',
            className,
        )}
    >
        <span className="bg-marker absolute inset-y-0 left-0 w-1" />
        <div className="space-y-4 p-5">
            <div>
                <p className="font-heading text-lg font-bold tracking-tight">
                    {LESSON.learner}
                </p>
                <p className="text-muted-foreground text-sm tabular-nums">
                    {LESSON.date}, {LESSON.time}
                </p>
            </div>

            <DetailList unstyled className="space-y-1.5 text-sm">
                {FACTS.map(({ label, value }) => (
                    <DetailItem
                        key={label}
                        label={label}
                        className="flex justify-between gap-4"
                        labelClassName="text-sm"
                        valueClassName="text-right font-bold tabular-nums"
                    >
                        {value}
                    </DetailItem>
                ))}
            </DetailList>

            <div className="border-border space-y-2 border-t pt-4">
                <Signature
                    who="Instruktor"
                    signedAt={INSTRUCTOR_SIGNS_AT}
                    minute={minute}
                />
                <Signature
                    who="Kursantka"
                    signedAt={LEARNER_SIGNS_AT}
                    minute={minute}
                />
            </div>
        </div>
    </div>
);
