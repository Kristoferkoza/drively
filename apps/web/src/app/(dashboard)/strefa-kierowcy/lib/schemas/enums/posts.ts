import { z } from 'zod';

export const driverZonePostKindSchema = z.enum([
    'EDUCATIONAL_MATERIAL',
    'LEGAL_UPDATE',
    'JOB_OFFER',
]);

export type DriverZonePostKind = z.infer<typeof driverZonePostKindSchema>;
// Not a z.infer any more: the schema behind it had no reader and went with the
// rest of the dead enums (L26-HYG-03). The type does have readers, so it keeps
// the same members written out - a sort key the API accepts, named on the client.
export type DriverZonePostSort =
    'NEWEST' | 'FEATURED' | 'HIGHEST_RATED' | 'POPULAR';
