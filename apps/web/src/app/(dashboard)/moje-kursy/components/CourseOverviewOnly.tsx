'use client';

import type { ReactNode } from 'react';
import { usePathname } from 'next/navigation';

/** Renders its content on the course overview only, so the other tabs start with the tabs. */
export const CourseOverviewOnly = ({
    overviewHref,
    children,
}: {
    overviewHref: string;
    children: ReactNode;
}) => (usePathname() === overviewHref ? children : null);
