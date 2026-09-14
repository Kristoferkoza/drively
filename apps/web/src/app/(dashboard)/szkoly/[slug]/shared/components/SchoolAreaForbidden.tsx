import { EmptyStateAction } from '@/components/EmptyState';
import { ForbiddenState } from '@/components/ForbiddenState';

import { schoolRoutes } from '@/lib/routes';

import { describeAreaDenial, type DeniedRequirement } from '../lib/area-denial';

// `notFound()` made you-may-not and there-is-nothing-here the same screen, so an
// instructor learned neither that the section exists nor whom to ask. The wording
// is not a prop: `denied` names the permission and `areaDenial` owns the sentence.
export const SchoolAreaForbidden = ({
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
    const { title, description } = describeAreaDenial(denied);

    return (
        <ForbiddenState
            title={title}
            description={description}
            titleAs={titleAs}
            action={
                <EmptyStateAction
                    href={schoolRoutes.dashboard.format({ schoolSlug })}
                >
                    Wróć do centrum szkoły
                </EmptyStateAction>
            }
        />
    );
};
