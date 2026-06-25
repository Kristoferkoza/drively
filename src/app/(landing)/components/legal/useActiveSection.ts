'use client';

import { useEffect, useState } from 'react';

/**
 * Scroll-spy for the legal "lane" table of contents. Tracks which §section is
 * currently in the reading band of the viewport so the lane can mark the
 * reader's position along the route.
 *
 * Progressive enhancement: with JS off, the anchors still work and no section
 * is highlighted — nothing breaks.
 */
export const useActiveSection = (ids: string[]): string | null => {
    const [activeId, setActiveId] = useState<string | null>(ids[0] ?? null);
    const key = ids.join('|');

    useEffect(() => {
        const sectionIds = key ? key.split('|') : [];
        const elements = sectionIds
            .map((id) => document.getElementById(id))
            .filter((el): el is HTMLElement => el !== null);

        if (elements.length === 0) return;

        const observer = new IntersectionObserver(
            (entries) => {
                const inBand = entries
                    .filter((entry) => entry.isIntersecting)
                    .sort(
                        (a, b) =>
                            a.boundingClientRect.top - b.boundingClientRect.top,
                    );

                if (inBand[0]) {
                    setActiveId(inBand[0].target.id);
                }
            },
            // Reading band: a slice in the upper third of the viewport.
            { rootMargin: '-25% 0px -65% 0px', threshold: 0 },
        );

        elements.forEach((element) => observer.observe(element));

        return () => observer.disconnect();
    }, [key]);

    return activeId;
};
