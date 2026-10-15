'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';

// Next resets the window on navigation, but the panel scrolls this column, which
// kept the previous page's offset and opened the next page below its title.
export const DashboardScrollArea = ({ children }: { children: ReactNode }) => {
    const ref = useRef<HTMLDivElement>(null);
    const pathname = usePathname();

    useEffect(() => {
        // Next has already brought a linked section (`#naleznosci`) into view.
        if (window.location.hash) return;
        ref.current?.scrollTo({ top: 0 });
    }, [pathname]);

    return (
        <div ref={ref} className="flex flex-1 flex-col overflow-auto">
            {children}
        </div>
    );
};
