import type { DrivingSchool } from "@/lib/school/schemas";

export const getCheapestCourse = (courses: DrivingSchool['courses']) => {
    return courses.reduce<(typeof courses)[number] | null>(
        (cheapest, current) => {
            if (!cheapest) return current;
            return current.basePrice < cheapest.basePrice ? current : cheapest;
        },
        null,
    );
};