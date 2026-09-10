import { z } from 'zod';

import { theoryApiPaths } from '@/server/api-paths/theory';
import { publicQuery } from '@/server/public-api';

const attributionSchema = z.object({ attribution: z.string().min(1) });

/**
 * Names the source of the questions on every screen that shows them (LEGAL-06).
 *
 * The sentence is built by the backend so the web and the mobile app say the
 * same thing, and it carries the catalogue version the ministry publishes.
 * Renders nothing when no release is published: a deployment without questions
 * has nothing to attribute.
 */
export const QuestionSourceNote = async () => {
    const source = await publicQuery(
        theoryApiPaths.publicCatalog.format(),
        attributionSchema,
    );
    if (!source) return null;

    return (
        <p className="text-muted-foreground text-xs">{source.attribution}</p>
    );
};
