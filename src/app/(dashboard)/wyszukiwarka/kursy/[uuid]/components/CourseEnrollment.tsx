'use client';

import { useMemo } from 'react';
import Link from 'next/link';

import { ArrowLeft, CreditCard, Info } from 'lucide-react';
import { parseAsString, useQueryStates } from 'nuqs';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import {
    Tooltip,
    TooltipContent,
    TooltipTrigger,
} from '@/components/ui/tooltip';

import { parseCsvUnique } from '@/utils/csv';
import { formatPrice } from '@/utils/price';

import type { SchoolCourse } from '../lib/schemas';
import { CourseExtraCard } from './CourseExtraCard';
import { InstructorSelectCard } from './InstructorSelectCard';
import { LetSchoolChooseInstructorCard } from './LetSchoolChooseInstructorCard';

export const CourseEnrollment = ({ course }: { course: SchoolCourse }) => {
    const [{ instructor, extras }, setQuery] = useQueryStates(
        {
            instructor: parseAsString.withDefault(''),
            extras: parseAsString.withDefault(''),
        },
        {
            history: 'replace',
            scroll: false,
        },
    );

    const selectedInstructorUuid = instructor || null;

    const selectedExtraUuids = useMemo(() => {
        return parseCsvUnique(extras);
    }, [extras]);

    const extrasByUuid = useMemo(() => {
        return new Map(course.courseExtras.map((e) => [e.uuid, e]));
    }, [course.courseExtras]);

    const availableInstructors = useMemo(() => {
        return course.instructors.filter((i) =>
            i.categories.includes(course.category),
        );
    }, [course.instructors, course.category]);

    const totalPrice = useMemo(() => {
        const extrasTotal = selectedExtraUuids.reduce((sum, extraUuid) => {
            const extra = extrasByUuid.get(extraUuid);
            return sum + (extra?.price ?? 0);
        }, 0);

        return course.price + extrasTotal;
    }, [course.price, selectedExtraUuids, extrasByUuid]);

    const toggleExtra = (extraUuid: string) => {
        const next = selectedExtraUuids.includes(extraUuid)
            ? selectedExtraUuids.filter((x) => x !== extraUuid)
            : [...selectedExtraUuids, extraUuid];

        setQuery({
            extras: next.length ? next.join(',') : null,
        });
    };

    const selectInstructor = (uuid: string | null) => {
        setQuery({
            instructor: uuid ?? null,
        });
    };

    const checkoutHref = useMemo(() => {
        const params = new URLSearchParams();
        params.set('category', String(course.category));
        if (instructor) params.set('instructor', instructor);
        if (extras) params.set('extras', extras);

        const qs = params.toString();
        return `/wyszukiwarka/kursy/${course.uuid}/platnosc${qs ? `?${qs}` : ''}`;
    }, [course.uuid, course.category, instructor, extras]);

    return (
        <div className="mx-auto w-full space-y-6 px-4">
            {/* Header */}
            <div className="flex items-start gap-3">
                <Button
                    variant="ghost"
                    size="circle"
                    className="shrink-0"
                    aria-label="Wróć"
                    asChild
                >
                    <Link href={`/wyszukiwarka/szkoly/${course.schoolUuid}`}>
                        <ArrowLeft
                            className="size-5 shrink-0"
                            aria-hidden="true"
                        />
                    </Link>
                </Button>

                <div className="min-w-0">
                    <h1 className="truncate text-xl font-bold">
                        Konfiguracja kursu
                    </h1>
                    <p className="text-muted-foreground text-sm">
                        {course.name}
                    </p>
                </div>
            </div>

            {/* Wybrany kurs */}
            <Card>
                <CardHeader className="pb-0">
                    <div className="flex items-center justify-between gap-3">
                        <CardTitle>Wybrany kurs</CardTitle>
                        <Badge variant="secondary">
                            Kat. {course.category}
                        </Badge>
                    </div>
                </CardHeader>
                <CardContent className="pt-0">
                    <div className="flex items-start justify-between gap-4">
                        <p className="text-muted-foreground text-sm">
                            {course.theoryHours}h teorii +{' '}
                            {course.practiceHours}h praktyki
                        </p>
                        <p className="text-xl font-bold">
                            {formatPrice(course.price)} zł
                        </p>
                    </div>
                </CardContent>
            </Card>

            {/* Dodatki */}
            {course.courseExtras.length > 0 && (
                <Card>
                    <CardHeader>
                        <CardTitle>Dodatki (opcjonalne)</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                        {course.courseExtras.map((extra) => (
                            <CourseExtraCard
                                key={extra.uuid}
                                extra={extra}
                                isSelected={selectedExtraUuids.includes(
                                    extra.uuid,
                                )}
                                onToggle={() => toggleExtra(extra.uuid)}
                            />
                        ))}
                    </CardContent>
                </Card>
            )}

            {/* Instruktor */}
            <Card>
                <CardHeader>
                    <div className="flex items-center gap-2">
                        <CardTitle>Wybierz instruktora</CardTitle>

                        <Tooltip>
                            <TooltipTrigger asChild>
                                <button
                                    type="button"
                                    className="focus-ring hover:bg-muted inline-flex size-8 items-center justify-center rounded-full"
                                    aria-label="Informacje o wyborze instruktora"
                                >
                                    <Info
                                        className="text-muted-foreground size-4 shrink-0"
                                        aria-hidden="true"
                                    />
                                </button>
                            </TooltipTrigger>
                            <TooltipContent>
                                <p className="max-w-xs">
                                    Możesz wybrać instruktora lub pozostawić
                                    decyzję szkole.
                                </p>
                            </TooltipContent>
                        </Tooltip>
                    </div>
                </CardHeader>

                <CardContent className="space-y-3">
                    <LetSchoolChooseInstructorCard
                        isSelected={selectedInstructorUuid === null}
                        onSelect={() => selectInstructor(null)}
                    />

                    {availableInstructors.map((inst) => (
                        <InstructorSelectCard
                            key={inst.uuid}
                            instructor={inst}
                            isSelected={selectedInstructorUuid === inst.uuid}
                            onSelect={() => selectInstructor(inst.uuid)}
                            requiredCategory={course.category}
                        />
                    ))}

                    {availableInstructors.length === 0 && (
                        <p className="text-muted-foreground text-sm">
                            Brak instruktorów dla kategorii {course.category}.
                        </p>
                    )}
                </CardContent>
            </Card>

            {/* Podsumowanie */}
            <Card className="border-primary/40">
                <CardHeader>
                    <CardTitle>Podsumowanie</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="space-y-2">
                        <div className="flex justify-between text-sm">
                            <span className="text-muted-foreground">
                                {course.name} (kat. {course.category})
                            </span>
                            <span>{formatPrice(course.price)} zł</span>
                        </div>

                        {selectedExtraUuids.map((extraUuid) => {
                            const extra = extrasByUuid.get(extraUuid);
                            if (!extra) return null;

                            return (
                                <div
                                    key={extraUuid}
                                    className="flex justify-between text-sm"
                                >
                                    <span className="text-muted-foreground">
                                        {extra.name}
                                    </span>
                                    <span>+{formatPrice(extra.price)} zł</span>
                                </div>
                            );
                        })}
                    </div>

                    <Separator className="my-3" />

                    <div className="flex items-end justify-between gap-4">
                        <p className="text-muted-foreground text-sm">
                            Do zapłaty
                        </p>
                        <p className="text-primary text-2xl font-bold">
                            {formatPrice(totalPrice)} zł
                        </p>
                    </div>
                </CardContent>
            </Card>

            {/* CTA */}
            <div className="bg-background/80 sticky bottom-0 -mx-4 border-t px-4 py-4 backdrop-blur">
                <Button className="w-full" asChild>
                    <Link href={checkoutHref}>
                        <CreditCard
                            className="size-4 shrink-0"
                            aria-hidden="true"
                        />
                        Przejdź do płatności
                    </Link>
                </Button>
            </div>
        </div>
    );
};
