'use client';

import { usePathname, useSearchParams } from 'next/navigation';

/** The address of the list being looked at, so a page opened from it can return there. */
export const useLessonReturnHref = () => {
    const pathname = usePathname();
    const search = useSearchParams().toString();

    return search ? `${pathname}?${search}` : pathname;
};
