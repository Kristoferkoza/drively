'use client';

import { useCallback, useMemo, useState } from 'react';

import { pickCourse } from '@/components/school-search/results/course-pick';
import type { DrivingSchool } from '@/components/school-search/schemas';

import type { LicenseCategoryCode } from '@/lib/category';

import type { ComparedSchool } from './comparison';

/** Three fit on a phone and are enough to make a decision; four is a table. */
export const MAX_COMPARED_SCHOOLS = 3;

// The selection keeps whole schools, not uuids, so a district filter cannot
// narrow the comparison set the learner assembled.
export function useSchoolComparison(category: LicenseCategoryCode | null) {
    const [selected, setSelected] = useState<DrivingSchool[]>([]);

    const toggle = useCallback((school: DrivingSchool) => {
        setSelected((current) => {
            const without = current.filter((item) => item.uuid !== school.uuid);
            if (without.length !== current.length) return without;
            if (current.length >= MAX_COMPARED_SCHOOLS) return current;
            return [...current, school];
        });
    }, []);

    const clear = useCallback(() => setSelected([]), []);

    const isSelected = useCallback(
        (uuid: string) => selected.some((item) => item.uuid === uuid),
        [selected],
    );

    const entries: ComparedSchool[] = useMemo(
        () =>
            selected.map((school) => ({
                school,
                course: pickCourse(school.courses, category),
            })),
        [selected, category],
    );

    return {
        clear,
        entries,
        isFull: selected.length >= MAX_COMPARED_SCHOOLS,
        isSelected,
        selected,
        toggle,
    };
}
