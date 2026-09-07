import { SearchIcon } from 'lucide-react';

import { EmptyState, EmptyStateAction } from '@/components/EmptyState';

import { BRAND_NAME } from '@/lib/brand';
import { isModuleEnabled } from '@/lib/feature-flags';
import { searchRoutes } from '@/lib/routes';

import type { MyCourse } from '../lib/schemas';
import { sortMyCourses } from '../lib/utils';
import { CourseCard } from './CourseCard';

export const CourseList = ({ courses }: { courses: MyCourse[] }) => {
    const sortedCourses = sortMyCourses(courses);

    if (sortedCourses.length === 0) {
        return (
            <EmptyState
                title="Brak kursów"
                description={`Nie masz jeszcze aktywnego kursu w aplikacji ${BRAND_NAME}.`}
                action={
                    isModuleEnabled('marketplace') ? (
                        <EmptyStateAction
                            href={searchRoutes.categoryPicker.format()}
                            icon={SearchIcon}
                        >
                            Znajdź kurs
                        </EmptyStateAction>
                    ) : undefined
                }
            />
        );
    }

    return (
        <section className="space-y-3">
            <div>
                <h2 className="font-heading text-foreground text-lg font-bold tracking-tight">
                    Twoje kursy
                </h2>
                <p className="text-muted-foreground text-sm">
                    Śledź postęp teorii, praktyki, płatności i najbliższe
                    lekcje.
                </p>
            </div>

            <div className="space-y-3">
                {sortedCourses.map((course) => (
                    <CourseCard key={course.uuid} course={course} />
                ))}
            </div>
        </section>
    );
};
