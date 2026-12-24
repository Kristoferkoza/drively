'use client';

import { useRef, useState } from 'react';

import { Heading } from '@/components/Heading';

import { useSceneProgress } from '@/hooks/use-scene-progress';
import { cn } from '@/lib/cn';

import { formatClock } from '../lib/lesson';
import { getRelayFrame, type RelayStep } from '../lib/relay';
import { RelayMap } from './RelayMap';
import { RelayScreens } from './RelayScreens';
import styles from './landing.module.css';

const STEPS: {
    step: RelayStep;
    minute: number;
    title: string;
    text: string;
}[] = [
    {
        step: 0,
        minute: 2,
        title: 'Przy krawężniku podpisuje instruktor',
        text: 'Kursantka, godziny i auto są już we wpisie, bo jazda była w kalendarzu. Instruktor dopisuje kilometry i podpisuje, zanim wysiądzie.',
    },
    {
        step: 1,
        minute: 4,
        title: 'W tramwaju podpisuje kursantka',
        text: 'Widzi ten sam wpis na swoim telefonie. Po podpisie nikt go po cichu nie zmieni, bo każda poprawka zostaje w historii.',
    },
    {
        step: 2,
        minute: 5,
        title: 'W biurze jazda jest już policzona',
        text: 'Godziny dopisały się do kursu, a karta z dwoma podpisami czeka na wydruk. Nikt jej nie przepisuje z zeszytu.',
    },
];

export const LessonRelaySection = () => {
    const sceneRef = useRef<HTMLDivElement>(null);
    const [frame, setFrame] = useState({ step: 0 as RelayStep, minute: 0 });

    useSceneProgress(sceneRef, 'through', (progress) => {
        const { step, minute, pan } = getRelayFrame(progress);
        sceneRef.current?.style.setProperty('--pan', String(pan));
        setFrame((current) =>
            current.step === step && current.minute === minute
                ? current
                : { step, minute },
        );
    });

    return (
        <section id="jazda" aria-labelledby="relay-title">
            <Heading level={2} id="relay-title" className="sr-only">
                Jeden wpis, trzy ekrany
            </Heading>

            <div
                ref={sceneRef}
                className={cn(
                    'relative motion-reduce:hidden',
                    styles.relayScene,
                )}
            >
                <div
                    className={cn(
                        'border-border sticky top-0 grid grid-rows-[minmax(0,1fr)_auto] border-y lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:grid-rows-1',
                        styles.relayView,
                    )}
                >
                    <div
                        aria-hidden="true"
                        className="relative grid place-items-center overflow-hidden lg:order-2"
                    >
                        <RelayMap />
                        <RelayScreens {...frame} />
                    </div>

                    <div className="bg-background border-border flex flex-col justify-center gap-5 px-5 py-6 max-lg:border-t sm:px-10 lg:gap-8 lg:border-r xl:pl-[max(4rem,calc((100vw-80rem)/2+4rem))]">
                        <p
                            aria-hidden="true"
                            className="font-heading text-3xl font-bold tracking-tight tabular-nums lg:text-5xl"
                        >
                            {formatClock(frame.minute)}
                        </p>
                        <ol className="grid">
                            {STEPS.map(({ step, title, text }) => (
                                <li
                                    key={title}
                                    className={cn(
                                        'col-start-1 row-start-1 max-w-md space-y-3 transition-opacity duration-300',
                                        step !== frame.step && 'opacity-0',
                                    )}
                                >
                                    <Heading
                                        level={3}
                                        size="md"
                                        className="leading-tight text-balance lg:text-2xl"
                                    >
                                        {title}
                                    </Heading>
                                    <p className="text-muted-foreground text-pretty lg:text-lg">
                                        {text}
                                    </p>
                                </li>
                            ))}
                        </ol>
                    </div>
                </div>
            </div>

            <ol className="mx-auto hidden max-w-5xl space-y-16 px-5 py-16 motion-reduce:block sm:px-10">
                {STEPS.map(({ step, minute, title, text }) => (
                    <li
                        key={title}
                        className="grid items-center gap-8 lg:grid-cols-2"
                    >
                        <div className="space-y-3">
                            <p className="font-heading text-2xl font-bold tabular-nums">
                                {formatClock(minute)}
                            </p>
                            <Heading level={3} size="md">
                                {title}
                            </Heading>
                            <p className="text-muted-foreground text-pretty">
                                {text}
                            </p>
                        </div>
                        <div aria-hidden="true">
                            <RelayScreens step={step} minute={minute} />
                        </div>
                    </li>
                ))}
            </ol>
        </section>
    );
};
