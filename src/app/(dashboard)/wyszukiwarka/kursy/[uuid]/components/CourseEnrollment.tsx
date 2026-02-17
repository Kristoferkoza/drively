'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';

import { ArrowLeft, Check, CreditCard, Info } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import {
    Tooltip,
    TooltipContent,
    TooltipTrigger,
} from '@/components/ui/tooltip';

import { formatPrice } from '@/utils/price';

import type { CourseExtra, Instructor, SchoolCourse } from '../lib/schemas';
import { CourseExtraCard } from './CourseExtraCard';
import { InstructorSelectCard } from './InstructorSelectCard';
import { LetSchoolChooseInstructorCard } from './LetSchoolChooseInstructorCard';

export const CourseEnrollment = ({ course }: { course: SchoolCourse }) => {
    const router = useRouter();

    const [selectedInstructorUuid, setSelectedInstructorUuid] = useState<
        string | null
    >(null);
    const [selectedExtras, setSelectedExtras] = useState<string[]>([]);

    const availableInstructors = useMemo(() => {
        return course.instructors.filter((i) =>
            i.categories.includes(course.category),
        );
    }, [course.instructors, course.category]);

    const totalPrice = useMemo(() => {
        const extrasTotal = selectedExtras.reduce((sum, extraUuid) => {
            const extra = course.courseExtras.find((e) => e.uuid === extraUuid);
            return sum + (extra?.price ?? 0);
        }, 0);

        return course.price + extrasTotal;
    }, [course, selectedExtras]);

    const toggleExtra = (extraUuid: string) => {
        setSelectedExtras((prev) =>
            prev.includes(extraUuid)
                ? prev.filter((x) => x !== extraUuid)
                : [...prev, extraUuid],
        );
    };

    const handleContinue = () => {
        const params = new URLSearchParams();
        params.set('category', String(course.category));
        if (selectedInstructorUuid)
            params.set('instructor', selectedInstructorUuid);
        if (selectedExtras.length)
            params.set('extras', selectedExtras.join(','));

        router.push(
            `/wyszukiwarka/kursy/${course.uuid}/platnosc?${params.toString()}`,
        );
    };

    return (
        <div className="mx-auto w-full max-w-2xl space-y-6 px-4 pt-4 pb-28">
            {/* Header */}
            <div className="flex items-start gap-3">
                <Button
                    variant="ghost"
                    size="circle"
                    onClick={() => router.back()}
                    className="shrink-0"
                    aria-label="Wróć"
                >
                    <ArrowLeft className="size-5 shrink-0" aria-hidden="true" />
                </Button>

                <div>
                    <h1 className="text-xl font-bold">Konfiguracja kursu</h1>
                    <p className="text-muted-foreground text-sm">
                        {course.name}
                    </p>
                </div>
            </div>

            {/* Wybrany kurs */}
            <Card>
                <CardHeader>
                    <div className="flex items-center justify-between gap-3">
                        <CardTitle>Wybrany kurs</CardTitle>
                        <Badge variant="secondary">
                            Kat. {course.category}
                        </Badge>
                    </div>
                </CardHeader>
                <CardContent>
                    <div className="flex items-start justify-between gap-4">
                        <p className="text-muted-foreground text-sm">
                            {course.theoryHours}h teorii +{' '}
                            {course.practiceHours}h praktyki
                        </p>
                        <p className="text-xl font-bold">
                            {formatPrice(course.price)} zł
                        </p>
                    </div>

                    <div className="mt-4 flex items-center gap-2 text-sm text-green-600">
                        <Check className="size-4 shrink-0" aria-hidden="true" />
                        <span>Materiały szkoleniowe w cenie</span>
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
                        {course.courseExtras.map((extra: CourseExtra) => {
                            const isSelected = selectedExtras.includes(
                                extra.uuid,
                            );

                            return (
                                <CourseExtraCard
                                    key={extra.uuid}
                                    extra={extra}
                                    isSelected={isSelected}
                                    onToggle={() => toggleExtra(extra.uuid)}
                                />
                            );
                        })}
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
                        onSelect={() => setSelectedInstructorUuid(null)}
                    />

                    {availableInstructors.map((instructor: Instructor) => {
                        const isSelected =
                            selectedInstructorUuid === instructor.uuid;

                        return (
                            <InstructorSelectCard
                                key={instructor.uuid}
                                instructor={instructor}
                                isSelected={isSelected}
                                onSelect={() =>
                                    setSelectedInstructorUuid(instructor.uuid)
                                }
                                requiredCategory={'AM'}
                            />
                        );
                    })}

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

                        {selectedExtras.map((extraUuid) => {
                            const extra = course.courseExtras.find(
                                (e) => e.uuid === extraUuid,
                            );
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
                        <div>
                            <p className="text-muted-foreground text-sm">
                                Do zapłaty
                            </p>
                        </div>
                        <p className="text-primary text-2xl font-bold">
                            {formatPrice(totalPrice)} zł
                        </p>
                    </div>
                </CardContent>
            </Card>

            {/* CTA */}
            <div className="bg-background/80 sticky bottom-0 -mx-4 border-t px-4 py-4 backdrop-blur">
                <Button className="w-full" onClick={handleContinue}>
                    <CreditCard
                        className="size-4 shrink-0"
                        aria-hidden="true"
                    />
                    Przejdź do płatności
                </Button>
            </div>
        </div>
    );
};
