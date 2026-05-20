import type { Metadata } from 'next';

import { ClipboardList } from 'lucide-react';

import { DashboardHeader } from '@/components/DashboardHeader';
import { EmptyState } from '@/components/EmptyState';

import { NextLessonBanner } from './components/NextLessonBanner';
import { getMyCourses } from './lib/api';

export const metadata: Metadata = {
    title: 'Moje kursy',
    description: 'Zobacz listę swoich kursów w aplikacji Drively.',
};

export default async function MyCoursesPage() {
    const courses = await getMyCourses();
    const nextLessonCourse = courses.find((course) => course.nextLessonAt);

    return (
        <div className="space-y-6">
            <DashboardHeader
                icon={ClipboardList}
                title="Moje kursy"
                description="Zarządzaj swoimi jazdami i śledź postępy"
            />

            {nextLessonCourse?.nextLessonAt ? (
                <NextLessonBanner
                    topic={`Jazda praktyczna kat. ${nextLessonCourse.category}`}
                    startDatetime={nextLessonCourse.nextLessonAt}
                    endDatetime={
                        new Date(
                            nextLessonCourse.nextLessonAt.getTime() +
                                90 * 60 * 1000,
                        )
                    }
                    instructorFullName={nextLessonCourse.instructor.name}
                />
            ) : (
                <EmptyState
                    title="Brak zaplanowanych jazd"
                    description="Nie masz aktualnie zaplanowanej najbliższej jazdy."
                    buttonText="Znajdź kurs"
                    buttonHref="/wyszukiwarka/wybierz-kategorie"
                />
            )}
        </div>
    );
}
