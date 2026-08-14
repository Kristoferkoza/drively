import { routePath } from './path';

/**
 * The editorial surface: reviewing what the legal-source watcher filed, and
 * publishing it. It sits outside the driver zone because it is not about the
 * learner, and the address should say so.
 */
export const editorialRoutes = {
    submissions: routePath('/redakcja/zgloszenia'),
} as const;
