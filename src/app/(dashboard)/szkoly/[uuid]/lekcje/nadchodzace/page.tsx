import { UpcomingLessons } from './components/UpcomingLessons';
import { exampleLessonsData } from './lib/mock';
import { groupUpcomingLessonsByDay } from './lib/utils';

export default function UpcomingLessonsPage() {
    const groupedLessons = groupUpcomingLessonsByDay(exampleLessonsData);

    return <UpcomingLessons groupedLessons={groupedLessons} />
}
