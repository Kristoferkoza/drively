'use client';

import { useId, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';

import { ChevronRight } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import type { LicenseCategoryCode } from '@/lib/category';
import { searchRoutes } from '@/lib/routes';

import type { Course } from '../lib/schemas';
import { CategoryFilter } from './CategoryFilter';
import { CourseList } from './CourseList';

interface CoursePricingSectionProps {
    courses: Course[];
    schoolUuid: string;
    categories: LicenseCategoryCode[];
    selectedCategory: LicenseCategoryCode | null;
    selectedCourseMode: string | null;
}

const getCoursePricingResetKey = ({
    courses,
    categories,
    selectedCategory,
    selectedCourseMode,
}: CoursePricingSectionProps) =>
    JSON.stringify({
        courseUuids: courses.map((course) => course.uuid),
        categories,
        selectedCategory,
        selectedCourseMode,
    });

export const CoursePricingSection = (props: CoursePricingSectionProps) => (
    <CoursePricingSectionContent
        key={getCoursePricingResetKey(props)}
        {...props}
    />
);

const CoursePricingSectionContent = ({
    courses,
    schoolUuid,
    categories,
    selectedCategory: selectedCategoryFromUrl,
    selectedCourseMode,
}: CoursePricingSectionProps) => {
    const router = useRouter();
    const categoryGroupId = useId();
    const coursesGroupId = useId();

    const resolvedInitialCategory = useMemo<LicenseCategoryCode | null>(() => {
        if (
            selectedCategoryFromUrl &&
            categories.includes(selectedCategoryFromUrl)
        ) {
            return selectedCategoryFromUrl;
        }

        if (categories.length === 1) return categories[0];

        return null;
    }, [categories, selectedCategoryFromUrl]);

    const [selectedCategory, setSelectedCategory] =
        useState<LicenseCategoryCode | null>(resolvedInitialCategory);

    const resolvedInitialCourseUuid = useMemo<string | null>(() => {
        if (!selectedCourseMode) return null;

        const candidateCourses = resolvedInitialCategory
            ? courses.filter(
                  (course) => course.category === resolvedInitialCategory,
              )
            : courses;

        return (
            candidateCourses.find((course) =>
                course.variants.some(
                    (variant) => variant.variantType === selectedCourseMode,
                ),
            )?.uuid ?? null
        );
    }, [courses, resolvedInitialCategory, selectedCourseMode]);

    const [selectedCourseUuid, setSelectedCourseUuid] = useState<string | null>(
        resolvedInitialCourseUuid,
    );

    const categoryRequirements = useMemo(() => {
        return courses.reduce<
            Partial<Record<LicenseCategoryCode, Course['requirements']>>
        >((acc, course) => {
            acc[course.category] = course.requirements;
            return acc;
        }, {});
    }, [courses]);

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

    const goToCourseDetails = () => {
        if (!selectedCourse) return;
        router.push(
            searchRoutes.course.format({ courseUuid: selectedCourse.uuid }),
        );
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
                        categoryRequirements={categoryRequirements}
                        selectedCategory={selectedCategory}
                        onChangeCategory={(cat) => {
                            setSelectedCategory(cat);
                            setSelectedCourseUuid(null);
                        }}
                    />
                )}

                <CourseList
                    groupId={coursesGroupId}
                    headerLabel={headerLabel}
                    courses={filteredCourses}
                    schoolUuid={schoolUuid}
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
