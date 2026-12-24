import type { ReactNode } from 'react';

import { Badge } from '@/components/ui/badge';

import { cn } from '@/lib/cn';

import {
    INSTRUCTOR_SIGNS_AT,
    LEARNER_SIGNS_AT,
    LESSON,
    formatHours,
} from '../lib/lesson';
import type { RelayStep } from '../lib/relay';
import { LessonCard } from './LessonCard';

const PhoneFrame = ({
    owner,
    action,
    done,
    children,
}: {
    owner: string;
    action: string;
    done: boolean;
    children: ReactNode;
}) => (
    <div className="bg-background flex w-[19.5rem] flex-col gap-2 rounded-lg border-[6px] border-gray-800 p-3">
        <p className="text-muted-foreground flex h-11 items-center px-1 text-sm font-bold">
            {owner}
        </p>
        {children}
        <span
            className={cn(
                'flex h-11 items-center justify-center rounded-md text-sm font-bold transition-colors duration-300',
                done
                    ? 'text-success-text bg-green-600/10'
                    : 'bg-primary text-white',
            )}
        >
            {done ? 'Podpisane' : action}
        </span>
    </div>
);

const PHONES = [
    {
        owner: `${LESSON.instructor}, instruktor`,
        action: 'Podpisz jako instruktor',
        signedAt: INSTRUCTOR_SIGNS_AT,
    },
    {
        owner: `${LESSON.learner}, kursantka`,
        action: 'Podpisz kartę',
        signedAt: LEARNER_SIGNS_AT,
    },
];

const EARLIER_LESSONS = [
    { date: '17 grudnia, 15:30–17:00', topic: 'Skrzyżowania z tramwajem' },
    { date: '12 grudnia, 8:00–9:30', topic: 'Plac manewrowy' },
];

const OfficeRow = ({ date, topic }: { date: string; topic: string }) => (
    <div className="flex items-center justify-between gap-3 py-2.5">
        <div className="min-w-0">
            <p className="truncate text-sm font-bold tabular-nums">{date}</p>
            <p className="text-muted-foreground truncate text-xs">{topic}</p>
        </div>
        <Badge variant="success">Dwa podpisy</Badge>
    </div>
);

const OfficeWindow = ({ arrived }: { arrived: boolean }) => {
    const hours = arrived ? LESSON.hoursAfter : LESSON.hoursBefore;

    return (
        <div className="border-border bg-card w-[21.5rem] overflow-hidden rounded-lg border sm:w-[30rem]">
            <div className="border-border flex items-baseline justify-between gap-4 border-b px-5 py-4">
                <p className="font-heading text-lg font-bold tracking-tight">
                    {LESSON.learner}
                </p>
                <p className="text-muted-foreground text-sm">Kurs B</p>
            </div>
            <div className="space-y-2 px-5 py-4">
                <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Wyjeżdżone</span>
                    <span className="font-bold tabular-nums">
                        {formatHours(hours)} z {LESSON.hoursRequired} godz.
                    </span>
                </div>
                <div className="bg-muted h-2 overflow-hidden rounded-full">
                    <div
                        className="h-full origin-left bg-blue-600 transition-transform delay-300 duration-700 ease-out"
                        style={{
                            transform: `scaleX(${hours / LESSON.hoursRequired})`,
                        }}
                    />
                </div>
            </div>
            <div className="pb-4">
                <div
                    className={cn(
                        'grid transition-[grid-template-rows] delay-200 duration-500 ease-out',
                        arrived ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]',
                    )}
                >
                    <div className="overflow-hidden">
                        <div className="border-l-marker border-b-border border-b border-l-4 pr-5 pl-4">
                            <OfficeRow
                                date="22 grudnia, 13:30–15:00"
                                topic={LESSON.topic}
                            />
                        </div>
                    </div>
                </div>
                <div className="divide-border divide-y px-5">
                    {EARLIER_LESSONS.map((lesson) => (
                        <OfficeRow key={lesson.date} {...lesson} />
                    ))}
                </div>
            </div>
        </div>
    );
};

const layer =
    'col-start-1 row-start-1 transition-[opacity,transform] duration-500 ease-out';

/** The record stays in the middle; the phone or the window around it changes. */
export const RelayScreens = ({
    step,
    minute,
}: {
    step: RelayStep;
    minute: number;
}) => (
    <div className="relative grid place-items-center max-sm:scale-90">
        {PHONES.map((phone, index) => (
            <div
                key={phone.owner}
                className={cn(
                    layer,
                    index < step && '-translate-x-40 opacity-0',
                    index > step && 'translate-x-40 opacity-0',
                )}
            >
                <PhoneFrame
                    owner={phone.owner}
                    action={phone.action}
                    done={minute >= phone.signedAt}
                >
                    <LessonCard minute={minute} className="invisible" />
                </PhoneFrame>
            </div>
        ))}
        <LessonCard
            minute={minute}
            className={cn(
                layer,
                'w-[17.25rem]',
                step === 2 && '-translate-y-6 scale-50 opacity-0',
            )}
        />
        <div className={cn(layer, step < 2 && 'translate-x-40 opacity-0')}>
            <OfficeWindow arrived={step === 2} />
        </div>
    </div>
);
