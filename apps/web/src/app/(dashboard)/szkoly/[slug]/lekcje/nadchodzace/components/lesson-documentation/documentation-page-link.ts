import type { LessonDocumentation } from '@/lib/lesson/schemas/documentation';

type DocumentationPagePermissions = Pick<
    LessonDocumentation['permissions'],
    'canViewAuditLog' | 'canCorrectOfficialEntry' | 'canExportOfficialEntry'
>;

// The documentation page holds the history, the corrections and the printout, each
// behind its own permission, so the link names only what this reader may open there.
export const getDocumentationPageLinkLabel = ({
    canViewAuditLog,
    canCorrectOfficialEntry,
    canExportOfficialEntry,
}: DocumentationPagePermissions): string | null => {
    const parts = [
        canViewAuditLog && 'historia',
        canCorrectOfficialEntry && 'korekty',
        canExportOfficialEntry && 'wydruk',
    ].filter((part): part is string => Boolean(part));
    const last = parts.pop();
    if (last === undefined) return null;

    const listed = parts.length > 0 ? `${parts.join(', ')} i ${last}` : last;
    return listed.charAt(0).toUpperCase() + listed.slice(1);
};
