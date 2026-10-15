'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';

// Next resets the window on navigation, but the panel scrolls this column, which
// kept the previous page's offset and opened the next page below its title.
export const DashboardScrollArea = ({ children }: { children: ReactNode }) => {
    const ref = useRef<HTMLDivElement>(null);
    const pathname = usePathname();

    useEffect(() => {
        const scroller = ref.current;
        if (!scroller) return;
        const id = decodeURIComponent(window.location.hash.slice(1));
        if (!id) {
            scroller.scrollTo({ top: 0 });
            return;
        }
        // The page streams in after its loading skeleton, so the browser's own jump to
        // the section misses it; the section only counts once it sits in this column.
        const reveal = () => {
            const target = document.getElementById(id);
            if (!target || !scroller.contains(target)) return false;
            target.scrollIntoView({ block: 'start' });
            return true;
        };
        if (reveal()) return;
        const observer = new MutationObserver(() => {
            if (reveal()) observer.disconnect();
        });
        observer.observe(scroller, { childList: true, subtree: true });
        return () => observer.disconnect();
    }, [pathname]);

    return (
        <div ref={ref} className="flex flex-1 flex-col overflow-auto">
            {children}
        </div>
    );
};
