import { z } from 'zod';

import { theoryApiPaths } from '@/server/api-paths/theory';
import { publicQuery } from '@/server/public-api';

const attributionSchema = z.object({ attribution: z.string().min(1) });

/**
 * Names the source of the questions on every screen that shows them. The backend builds
 * the sentence, with the ministry's catalogue version, so web and mobile say the same;
 * nothing renders when no release is published.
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
