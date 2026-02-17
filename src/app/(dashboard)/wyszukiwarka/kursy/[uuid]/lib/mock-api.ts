import { exampleSchools } from './mock';
import type { Course } from './schemas';

type GetCourseByUuidOptions = {
    /**
     * Artificial delay to simulate a real backend call.
     */
    delayMs?: number;
};

const sleep = (ms: number) =>
    new Promise<void>((resolve) => setTimeout(resolve, ms));

export async function getCourseByUuid(
    courseUuid: string,
    { delayMs = 250 }: GetCourseByUuidOptions = {},
): Promise<Course | null> {
    if (delayMs > 0) {
        await sleep(delayMs);
    }

    for (const school of exampleSchools.items) {
        const course = school.courses.find((c) => c.uuid === courseUuid);
        if (course) return course;
    }

    return null;
}
