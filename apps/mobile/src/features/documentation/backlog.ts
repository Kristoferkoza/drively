import { z } from 'zod';

import { fetchValidated } from '@/lib/api/client';
import { plural } from '@/lib/plural';

// The numbers behind the web home screen's badge, per school the asker works at,
// from the one backend selector: counted here would be a second definition of late.
const documentationBacklogSchema = z.object({
    schoolUuid: z.string(),
    outstandingDocumentation: z.number().int(),
    overdueDocumentation: z.number().int(),
});

export type DocumentationBacklog = z.infer<typeof documentationBacklogSchema>;

export function fetchDocumentationBacklog(): Promise<DocumentationBacklog[]> {
    return fetchValidated(
        z.array(documentationBacklogSchema),
        '/api/v1/dashboard/praca/',
    );
}

/** The line under the way into the queue; the plain description until the numbers arrive. */
export function describeDocumentationBacklog(
    backlog: DocumentationBacklog | undefined,
): string {
    if (!backlog) return 'Dokumentacja jazd czekająca na podpis';

    const outstanding = backlog.outstandingDocumentation;
    if (outstanding === 0) return 'Nic nie czeka na podpis';

    const waiting = `${outstanding} ${plural(
        outstanding,
        'wpis czeka',
        'wpisy czekają',
        'wpisów czeka',
    )} na podpis`;
    const overdue = backlog.overdueDocumentation;
    return overdue > 0 ? `${waiting}, ${overdue} po terminie` : waiting;
}
