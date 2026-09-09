import { useEffect, useState } from 'react';

const DESKTOP_MEDIA_QUERY = '(min-width: 768px)';

export type ScheduleCalendarView = 'mobile' | 'desktop';

// Returns `null` until mounted: both timelines render and CSS at `md` picks one,
// so hydration never mismatches and there is no flash of the wrong view.
export const useActiveScheduleCalendarView =
    (): ScheduleCalendarView | null => {
        const [view, setView] = useState<ScheduleCalendarView | null>(null);

        useEffect(() => {
            const mediaQuery = window.matchMedia(DESKTOP_MEDIA_QUERY);
            const syncView = () => {
                setView(mediaQuery.matches ? 'desktop' : 'mobile');
            };

            syncView();
            mediaQuery.addEventListener('change', syncView);

            return () => {
                mediaQuery.removeEventListener('change', syncView);
            };
        }, []);

        return view;
    };
