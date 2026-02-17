import type { SchoolCourse } from '../lib/schemas';

export const CourseEnrollment = ({ course }: { course: SchoolCourse }) => {
    return <div>{course.name}</div>;
};
