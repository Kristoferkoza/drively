import { routePath } from './path';

/** Outside the driver zone, because it is not about the learner and the address should say so. */
export const editorialRoutes = {
    root: routePath('/redakcja'),
    submissions: routePath('/redakcja/zgloszenia'),
} as const;
