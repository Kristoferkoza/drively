'use client';

import { useId, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';

import { ChevronRight } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import type { LicenseCategoryCode } from '@/lib/category';

import type { Course } from '../lib/schemas';
import { CategoryFilter } from './CategoryFilter';
import { CourseList } from './CourseList';

interface CoursePricingSectionProps {
    courses: Course[];
    categories: LicenseCategoryCode[];
}

export const CoursePricingSection = ({
    courses,
    categories,
}: CoursePricingSectionProps) => {
    const router = useRouter();
    const categoryGroupId = useId();
    const coursesGroupId = useId();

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

    const clearSelection = () => setSelectedCourseUuid(null);

    const goToCourseDetails = () => {
        if (!selectedCourse) return;
        router.push(`/wyszukiwarka/szkoly/kurs/${selectedCourse.uuid}`);
    };

    return (
        <Card className="border-primary">
            <CardHeader>
                <CardTitle>Cennik kursów</CardTitle>
            </CardHeader>

            <CardContent className="space-y-5">
                {categories.length > 1 && (
                    <CategoryFilter
                        groupId={categoryGroupId}
                        categories={categories}
                        selectedCategory={selectedCategory}
                        onChangeCategory={(cat) => {
                            setSelectedCategory(cat);
                            clearSelection();
                        }}
                    />
                )}

                <CourseList
                    groupId={coursesGroupId}
                    headerLabel={headerLabel}
                    courses={filteredCourses}
                    selectedCourseUuid={selectedCourseUuid}
                    onSelectCourse={setSelectedCourseUuid}
                />

                <Button
                    type="button"
                    className="w-full"
                    disabled={!selectedCourse}
                    onClick={goToCourseDetails}
                >
                    Przejdź do szczegółów kursu
                    <ChevronRight
                        className="size-4 shrink-0"
                        aria-hidden="true"
                    />
                </Button>
            </CardContent>
        </Card>
    );
};
