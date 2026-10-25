import { useQuery } from '@tanstack/react-query';

import { keys } from '@/lib/query/keys';

import { fetchCourseLessons } from './api';
import { monthOf } from './lessonMonths';

// The window is the school's and arrives with the course calendar, as on the web;
// the current month shares its cache entry with the lessons screen.
export function useCancellationPolicyHours(uuid: string): number | undefined {
    const month = monthOf(new Date());
    const calendar = useQuery({
        queryKey: keys.courses.lessons(uuid, month.dateFrom),
        queryFn: () => fetchCourseLessons(uuid, month.dateFrom, month.dateTo),
        enabled: Boolean(uuid),
    });
    return calendar.data?.cancellationPolicyHours;
}
