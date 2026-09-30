import 'server-only';

import type { ReactNode } from 'react';

import { SchoolAreaForbidden } from '../shared/components/SchoolAreaForbidden';
import type { DeniedRequirement } from '../shared/lib/area-denial';
import {
    canAccessSchoolWideDocuments,
    canAccessStudentOperations,
} from '../shared/lib/school-area-navigation';
import {
    getSchoolAccessOrForbidden,
    isSchoolAreaDenied,
    type SchoolAccess,
} from './access';

type StudentOperationsTab = Extract<
    DeniedRequirement,
    | 'tab:operations:tasks'
    | 'tab:operations:inquiries'
    | 'tab:operations:authority-reports'
    | 'tab:operations:register'
>;

type StudentOperationsAccess =
    | { access: SchoolAccess; denial: null }
    | { access: null; denial: ReactNode };

const deny = (slug: string, denied: DeniedRequirement) => ({
    access: null,
    denial: (
        <SchoolAreaForbidden titleAs="h2" schoolSlug={slug} denied={denied} />
    ),
});

// These tabs open under `students:view`, but their endpoints gate at `students:manage`,
// and a `schoolWide` document is refused to a reach narrower than the centre. Asking
// both here names the refusal instead of a 404.
export const getStudentOperationsAccess = async (
    slug: string,
    tab: StudentOperationsTab,
    { schoolWide = false }: { schoolWide?: boolean } = {},
): Promise<StudentOperationsAccess> => {
    const access = await getSchoolAccessOrForbidden(slug, {
        requireCapabilitiesAny: ['students:view'],
    });
    if (isSchoolAreaDenied(access)) return deny(slug, access.requirement);
    if (!canAccessStudentOperations(access.schoolDetails)) {
        return deny(slug, tab);
    }
    if (schoolWide && !canAccessSchoolWideDocuments(access.schoolDetails)) {
        return deny(slug, 'tab:operations:school-wide');
    }
    return { access, denial: null };
};
