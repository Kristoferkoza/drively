import Link from 'next/link';

import { Heading } from '@/components/Heading';
import { Button } from '@/components/ui/button';

import { BRAND_NAME } from '@/lib/brand';
import { cn } from '@/lib/cn';
import { publicRoutes } from '@/lib/routes';

import { HeroRoad } from './HeroRoad';
import { LessonCard } from './LessonCard';
import styles from './landing.module.css';

export const HeroSection = () => (
    <section className="relative flex min-h-[calc(100dvh-4rem)] flex-col overflow-hidden">
        <div
            className={cn(
                'mx-auto grid w-full max-w-7xl grow gap-10 px-5 pt-12 pb-8 sm:px-10 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-end lg:gap-16 lg:pt-16 lg:pb-10 xl:px-16',
                styles.heroBody,
            )}
        >
            <div
                className={cn(
                    'max-w-3xl space-y-7 self-center',
                    styles.heroCopy,
                )}
            >
                <Heading
                    level={1}
                    className={cn(
                        'text-[2.375rem] leading-[1.06] sm:text-3xl lg:text-4xl xl:text-[4rem]',
                        styles.heroTitle,
                    )}
                >
                    <span className="block text-balance">
                        Instruktor domyka jazdę przy krawężniku.
                    </span>{' '}
                    <span className="block text-balance">
                        Biuro niczego nie przepisuje.
                    </span>
                </Heading>
                <p className="text-muted-foreground max-w-xl text-lg text-pretty">
                    {BRAND_NAME} prowadzi kurs na prawo jazdy od pierwszego
                    pytania z teorii po ostatni podpis. Instruktor, kursant i
                    biuro patrzą na ten sam wpis, każdy na swoim ekranie.
                </p>
                <div className="flex flex-col gap-3 sm:flex-row">
                    <Button asChild>
                        <a href="#jazda">Zobacz, jak to wygląda</a>
                    </Button>
                    <Button variant="outline" asChild>
                        <Link href={publicRoutes.theoryExamStart.format()}>
                            Rozwiąż próbny egzamin
                        </Link>
                    </Button>
                </div>
            </div>

            <div aria-hidden="true" className="max-lg:hidden">
                <LessonCard minute={0} className={styles.lessonCardArrives} />
            </div>
        </div>

        <HeroRoad />
    </section>
);
