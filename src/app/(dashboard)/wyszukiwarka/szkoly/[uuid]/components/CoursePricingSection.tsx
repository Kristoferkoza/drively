'use client';

import { useId, useMemo, useState } from 'react';
import { redirect } from 'next/navigation';

import { Check, ChevronRight } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import type { LicenseCategoryCode } from '@/lib/category';
import { cn } from '@/lib/cn';
import { formatPriceWithCurrency } from '@/utils/price';

import type { Course } from '../lib/schemas';

interface CoursePricingSectionProps {
    courses: Course[];
    categories: LicenseCategoryCode[];
}

export const CoursePricingSection = ({
    courses,
    categories,
}: CoursePricingSectionProps) => {
    const categoryGroupId = useId();
    const coursesGroupId = useId();

    const handleSelect = (course: Course) =>
        redirect(`/wyszukiwarka/szkoly/kurs/${course.uuid}`);

    const [selectedCategory, setSelectedCategory] =
        useState<LicenseCategoryCode | null>(
            categories.length === 1 ? categories[0] : null,
        );

    const [selectedCourseUuid, setSelectedCourseUuid] = useState<string | null>(
        null,
    );

    const filteredCourses = useMemo(() => {
        if (!selectedCategory) return courses;
        return courses.filter((c) => c.category === selectedCategory);
    }, [courses, selectedCategory]);

    const selectedCourse = useMemo(
        () => courses.find((c) => c.uuid === selectedCourseUuid) ?? null,
        [courses, selectedCourseUuid],
    );

    const headerLabel = selectedCategory
        ? `Kursy kategorii ${selectedCategory}`
        : 'Dostępne kursy';

    return (
        <Card className="border-primary">
            <CardHeader>
                <CardTitle className="text-lg">Cennik kursów</CardTitle>
            </CardHeader>

            <CardContent className="space-y-5">
                {/* Category filter */}
                {categories.length > 1 && (
                    <fieldset className="space-y-2">
                        <legend className="text-muted-foreground text-sm font-medium">
                            Wybierz kategorię
                        </legend>

                        <div
                            className="flex flex-wrap gap-2"
                            role="group"
                            aria-labelledby={categoryGroupId}
                        >
                            <span id={categoryGroupId} className="sr-only">
                                Filtr kategorii
                            </span>

                            <Button
                                type="button"
                                variant={
                                    selectedCategory === null
                                        ? 'default'
                                        : 'outline'
                                }
                                size="sm"
                                aria-pressed={selectedCategory === null}
                                onClick={() => {
                                    setSelectedCategory(null);
                                    setSelectedCourseUuid(null);
                                }}
                            >
                                Wszystkie
                            </Button>

                            {categories.map((cat) => (
                                <Button
                                    key={cat}
                                    type="button"
                                    variant={
                                        selectedCategory === cat
                                            ? 'default'
                                            : 'outline'
                                    }
                                    size="sm"
                                    aria-pressed={selectedCategory === cat}
                                    onClick={() => {
                                        setSelectedCategory(cat);
                                        setSelectedCourseUuid(null);
                                    }}
                                >
                                    Kat. {cat}
                                </Button>
                            ))}
                        </div>
                    </fieldset>
                )}

                {/* Courses list */}
                <section className="space-y-3" aria-labelledby={coursesGroupId}>
                    <p
                        id={coursesGroupId}
                        className="text-muted-foreground text-sm font-medium"
                    >
                        {headerLabel}
                    </p>

                    {filteredCourses.length === 0 ? (
                        <p className="text-muted-foreground py-4 text-center text-sm">
                            Brak kursów w wybranej kategorii
                        </p>
                    ) : (
                        <div className="space-y-2">
                            {filteredCourses.map((course) => {
                                const isSelected =
                                    selectedCourseUuid === course.uuid;

                                const metaId = `course-meta-${course.uuid}`;

                                return (
                                    <button
                                        key={course.uuid}
                                        type="button"
                                        aria-pressed={isSelected}
                                        aria-describedby={metaId}
                                        onClick={() =>
                                            setSelectedCourseUuid(course.uuid)
                                        }
                                        className={cn(
                                            'focus-ring w-full rounded-xl border-2 p-4 text-left transition',
                                            isSelected
                                                ? 'border-primary bg-primary/5 shadow-sm'
                                                : 'border-border bg-card hover:border-primary hover:shadow-sm',
                                        )}
                                    >
                                        <div className="flex items-start justify-between gap-3">
                                            <div className="min-w-0 flex-1 space-y-2">
                                                <div className="flex flex-wrap items-center gap-2">
                                                    <span className="text-foreground font-semibold">
                                                        Kurs kategorii{' '}
                                                        {course.category}
                                                    </span>

                                                    <Badge
                                                        variant={
                                                            isSelected
                                                                ? 'secondary'
                                                                : 'default'
                                                        }
                                                        showIcon={false}
                                                    >
                                                        Kat. {course.category}
                                                    </Badge>

                                                    {course.installmentsAvailable && (
                                                        <Badge variant="success">
                                                            Raty dostępne
                                                        </Badge>
                                                    )}
                                                </div>

                                                <div
                                                    id={metaId}
                                                    className="text-muted-foreground flex flex-wrap gap-x-3 gap-y-1 text-xs"
                                                >
                                                    <span>
                                                        {course.theoryHours}h
                                                        teorii
                                                    </span>
                                                    <span>
                                                        {course.practiceHours}h
                                                        praktyki
                                                    </span>
                                                </div>
                                            </div>

                                            <div className="shrink-0 text-right">
                                                <p className="text-primary text-lg font-bold">
                                                    {formatPriceWithCurrency(
                                                        course.basePrice,
                                                    )}
                                                </p>

                                                <span
                                                    className={cn(
                                                        'text-primary mt-1 inline-flex items-center justify-end gap-1',
                                                        !isSelected &&
                                                            'sr-only',
                                                    )}
                                                >
                                                    <Check
                                                        className="size-4"
                                                        aria-hidden="true"
                                                    />
                                                    <span className="text-xs font-medium">
                                                        Wybrano
                                                    </span>
                                                </span>
                                            </div>
                                        </div>
                                    </button>
                                );
                            })}
                        </div>
                    )}
                </section>

                {/* Continue button */}
                <Button
                    type="button"
                    className="w-full"
                    disabled={!selectedCourse}
                    onClick={() =>
                        selectedCourse && handleSelect(selectedCourse)
                    }
                >
                    Przejdź do szczegółów kursu
                    <ChevronRight className="size-4" aria-hidden="true" />
                </Button>
            </CardContent>
        </Card>
    );
};
