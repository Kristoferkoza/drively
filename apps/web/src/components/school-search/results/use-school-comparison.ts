'use client';

import { useCallback, useMemo, useState } from 'react';

import { pickCourse } from '@/components/school-search/results/course-pick';
import type { DrivingSchool } from '@/components/school-search/schemas';

import type { LicenseCategoryCode } from '@/lib/category';

import type { ComparedSchool } from './comparison';

/** Three fit on a phone and are enough to make a decision; four is a table. */
export const MAX_COMPARED_SCHOOLS = 3;

/**
 * Which schools the learner put side by side (L26-DISC-03).
 *
 * The selection keeps the whole school, not just its uuid, and that is the point
 * rather than an optimisation: the criterion says a district filter must not
 * narrow the comparison set. Holding uuids would mean a school silently dropping
 * out of the comparison the moment a filter removed its card from the list, so
 * the set the learner assembled would quietly answer a different question than
 * the one they asked.
 */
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
