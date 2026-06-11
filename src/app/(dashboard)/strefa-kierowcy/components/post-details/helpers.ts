import { driverZoneApiPaths } from '@/server/api-paths/driver-zone';

export const getDriverZoneCtaRedirectHref = (
    postUuid: string,
    target: 'author' | 'employer' | 'external' | 'purchase' | 'source',
): string => {
    const baseHref = driverZoneApiPaths.postCtaRedirect.format({ postUuid });

    return `${baseHref}?target=${target}`;
};

export const getTextParagraphs = (value: string): string[] =>
    value
        .split('\n')
        .map((paragraph) => paragraph.trim())
        .filter(Boolean);
