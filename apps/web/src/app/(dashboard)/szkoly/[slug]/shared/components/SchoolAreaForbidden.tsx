import { EmptyStateAction } from '@/components/EmptyState';

import { schoolRoutes } from '@/lib/routes';
import { toSchoolPolicy } from '@/lib/work-permissions';

import { getWorkSchoolDetails } from '../../lib/api/school';
import type { DeniedRequirement } from '../lib/area-denial';
import { resolveDenialBack } from '../lib/area-denial-back';
import { AreaDenialState } from './AreaDenialState';

// `notFound()` made you-may-not and there-is-nothing-here the same screen, so an
// instructor learned neither that the section exists nor whom to ask. The wording
// is not a prop: `denied` names the permission and `areaDenial` owns the sentence.
export const SchoolAreaForbidden = async ({
    schoolSlug,
    denied,
    titleAs = 'h1',
}: {
    schoolSlug: string;
    denied: DeniedRequirement;
    // A denial that replaces the whole page is that page's heading. Inside an
    // area whose layout already titled the page, it is a section instead.
    titleAs?: 'h1' | 'h2';
}) => {
    // Cached per request: the page's own access check has already read it.
    const schoolDetails = await getWorkSchoolDetails(schoolSlug);
    const back = schoolDetails
        ? resolveDenialBack(denied, schoolSlug, toSchoolPolicy(schoolDetails))
        : null;

    return (
        <AreaDenialState
            denied={denied}
            titleAs={titleAs}
            action={
                back ? (
                    <EmptyStateAction href={back.href}>
                        {`Przejdź do zakładki „${back.label}”`}
                    </EmptyStateAction>
                ) : (
                    <EmptyStateAction
                        href={schoolRoutes.dashboard.format({ schoolSlug })}
                    >
                        Wróć do centrum szkoły
                    </EmptyStateAction>
                )
            }
        />
    );
};
