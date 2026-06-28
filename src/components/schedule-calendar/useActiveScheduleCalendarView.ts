import { useEffect, useState } from 'react';

const DESKTOP_MEDIA_QUERY = '(min-width: 768px)';

export type ScheduleCalendarView = 'mobile' | 'desktop';

/**
 * Resolves which schedule-calendar timeline should stay mounted.
 *
 * Returns `null` until the component has mounted on the client. During the
 * server render and the first client render both timelines are kept (CSS at the
 * `md` breakpoint decides which one is visible), so hydration never mismatches
 * and there is no flash of the wrong view. After mount the hook watches the same
 * `md` breakpoint and resolves to a single view, letting the calendar render
 * only the active timeline instead of building the mobile day column and the
 * full desktop week grid on every device.
 */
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
