import type { Metadata } from 'next';

import { ClipboardList } from 'lucide-react';

import { DashboardHeader } from '@/components/DashboardHeader';
import { EmptyState } from '@/components/EmptyState';
import type { DrivingLesson } from '@/lib/lesson/schemas';

import { NextLessonBanner } from './components/NextLessonBanner';
import { getMyCourses, getMyUpcomingLessons } from './lib/api';

export const metadata: Metadata = {
    title: 'Moje kursy',
    description: 'Zobacz listę swoich kursów w aplikacji Drively.',
};

const toLessonDateTime = (lesson: DrivingLesson, time: string): Date => {
    const [hours = '0', minutes = '0', seconds = '0'] = time.split(':');
    const date = new Date(lesson.date);
    date.setHours(Number(hours), Number(minutes), Number(seconds), 0);
    return date;
};

export default async function MyCoursesPage() {
    const [courses, upcomingLessons] = await Promise.all([
        getMyCourses(),
        getMyUpcomingLessons(1),
    ]);
    const nextLesson = upcomingLessons[0];

    return (
        <div className="space-y-6">
            <DashboardHeader
                icon={ClipboardList}
                title="Moje kursy"
                description="Zarządzaj swoimi jazdami i śledź postępy"
            />

            {nextLesson ? (
                <NextLessonBanner
                    topic={`Jazda praktyczna kat. ${nextLesson.category}`}
                    startDatetime={toLessonDateTime(
                        nextLesson,
                        nextLesson.startTime,
                    )}
                    endDatetime={toLessonDateTime(nextLesson, nextLesson.endTime)}
                    instructorFullName={nextLesson.instructorName}
                />
            ) : (
                <EmptyState
                    title="Brak zaplanowanych jazd"
                    description={
                        courses.length > 0
                            ? 'Nie masz aktualnie zaplanowanej najbliższej jazdy.'
                            : 'Nie masz jeszcze aktywnego kursu w aplikacji Drively.'
                    }
                    buttonText="Znajdź kurs"
                    buttonHref="/wyszukiwarka/wybierz-kategorie"
                />
            )}
        </div>
    );
}
